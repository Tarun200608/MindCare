const {test}=require("node:test");
const assert=require("node:assert/strict");
const {Types}=require("mongoose");
const jwt=require("jsonwebtoken");
const express=require("express");
const Safety=require("../models/HomeSafety");
const Alert=require("../models/WanderingAlert");
const User=require("../models/User");
const Connection=require("../models/CaregiverPatientConnection");
const {command,guide,near,reliable,boundary,checkStale,recordFix}=require("../services/homeSafety");
const {parseRoute,walk,deviation}=require("../services/walkingRoute");

function fixture(){
  const location={latitude:17,longitude:83,accuracyMeters:5,capturedAt:new Date()};
  const home={latitude:17.002,longitude:83,independent:true};
  const s=new Safety({patientId:new Types.ObjectId(),location,home,gps:"available",
    journey:{anchor:location,status:"returning",startedAt:new Date(),movedAt:new Date()}});
  s.save=async()=>s;
  return s;
}
function response(){
  return {code:"Ok",routes:[{distance:228,duration:190,geometry:{coordinates:[[83,17],[83,17.001],[83,17.002]]},
    legs:[{steps:[{distance:110,mode:"walking",maneuver:{type:"depart",bearing_after:0}},
    {distance:118,mode:"walking",maneuver:{type:"turn",modifier:"right"}},
    {distance:0,mode:"walking",maneuver:{type:"arrive"}}]}]}]};
}
const mockRoute=async(p,h)=>parseRoute(response(),p,h);
function socket(){
  const events=[];
  return {events,to:room=>({emit:(name,data)=>events.push({room,name,...data})})};
}

test("inside, boundary jitter and outside are distinct",()=>{
  assert.equal(boundary(84,100,8),"inside");
  for(const n of [95,98,100,103,106]) assert.equal(boundary(n,100,8),"uncertain");
  assert.equal(boundary(115,100,8),"outside");
  assert.notEqual(boundary(80,100,100),"inside");
});
test("only a validated walking route produces guidance",async t=>{
  const s=fixture();
  const old=process.env.VALHALLA_URL;
  t.after(()=>{if(old)process.env.VALHALLA_URL=old;else delete process.env.VALHALLA_URL;});
  delete process.env.VALHALLA_URL;
  await assert.rejects(walk(s.location,s.home));
  process.env.VALHALLA_URL="http://127.0.0.1:8002/";
  t.mock.method(global,"fetch",async(url,opts)=>{
    assert.equal(url.pathname,"/route");
    const body=JSON.parse(opts.body);
    assert.equal(body.costing,"pedestrian");
    assert.equal(body.shape_format,"geojson");
    return Response.json(response());
  });
  const route=await walk(s.location,s.home);
  assert.equal(route.remaining,228);
  assert.equal(route.stepMetres,110);
  assert.equal(route.modifier,"right");
  const bad=response();bad.routes[0].legs[0].steps[0].mode="driving";
  assert.throws(()=>parseRoute(bad,s.location,s.home));
  assert.throws(()=>parseRoute(response(),s.location,{latitude:1,longitude:2}));
  assert.throws(()=>parseRoute({code:"NoRoute"},s.location,s.home));
});
test("off-route movement recalculates and repeated deviation pauses",async()=>{
  const s=fixture();
  await guide(s,mockRoute);
  const line=s.journey.route.line;
  s.location.longitude+=.001;
  assert.ok(deviation(s.location,line)>50);
  let calls=0;
  const reroute=async()=>{calls++;return {...s.journey.route,line:[[17,83.001],[17.002,83.001]]};};
  assert.deepEqual(await guide(s,reroute),["recalculating"]);
  assert.equal(calls,1);
  s.journey.offRoute=false;s.home.wrongTurns=2;s.location.longitude-=.001;
  assert.deepEqual(await guide(s,reroute),["wrong"]);
  assert.equal(s.journey.status,"paused");
  assert.equal(s.journey.route,undefined);
});
test("no route, disabled walking and poor accuracy never give steps",async()=>{
  const s=fixture();
  assert.deepEqual(await guide(s,async()=>{throw Error();}),["noRoute"]);
  s.home.independent=false;await guide(s,mockRoute);
  assert.equal(s.journey.failure,"disabled");
  s.home.independent=true;s.location.accuracyMeters=100;
  assert.equal(reliable(s),false);
  await guide(s,mockRoute);
  assert.equal(s.journey.failure,"poor");
});
test("start inside or outside, event linkage, assistance, GPS interruption and stop",async t=>{
  const s=fixture(),io=socket(),event=new Types.ObjectId();
  let incident=null;
  t.mock.method(Alert,"findOne",async()=>incident);
  const old=process.env.VALHALLA_URL;
  t.after(()=>{if(old)process.env.VALHALLA_URL=old;else delete process.env.VALHALLA_URL;});
  process.env.VALHALLA_URL="http://localhost:8002/";
  t.mock.method(global,"fetch",async()=>Response.json(response()));
  s.home.independent=false;
  assert.equal(await command(s,"start",io),false);
  s.home.independent=true;
  assert.equal(await command(s,"start",io),true);
  assert.equal(s.journey.eventId,undefined);
  assert.equal(s.journey.status,"returning");
  await command(s,"pause",io);
  assert.equal(s.journey.status,"paused");
  incident={_id:event};
  await command(s,"start",io);
  assert.equal(String(io.events.at(-1).eventId),String(event));
  assert.equal(String(s.journey.eventId),String(event));
  await command(s,"assist",io);
  assert.equal(s.journey.status,"paused");
  const count=io.events.length;
  await command(s,"assist",io);assert.equal(io.events.length,count);
  await command(s,"gpsLost",io);
  assert.equal(s.gps,"unavailable");
  assert.equal(await command(s,"confirm",io),false);
  await command(s,"stop",io);
  assert.equal(s.journey.status,"stopped");
});
test("return to zone is distinct from reliable home confirmation",async t=>{
  const s=fixture(),io=socket(),event={_id:new Types.ObjectId(),status:"resolved"};
  s.journey=undefined;
  t.mock.method(Safety,"findOneAndUpdate",async()=>s);
  await recordFix(s.patientId,{...s.location.toObject(),capturedAt:new Date(Date.now()+10)},"inside",event,io,"te-IN");
  assert.equal(s.zoneState,"returned");assert.equal(near(s),false);
  assert.equal(s.language,"te-IN");
  s.journey={status:"returning",eventId:event._id};
  s.location.latitude=s.home.latitude;
  await guide(s,mockRoute);
  assert.equal(s.journey.status,"near");
  assert.ok(!s.journey.confirmedAt);
  t.mock.method(Alert,"findOne",async()=>null);
  const update=t.mock.method(Alert,"updateOne",async()=>{});
  await command(s,"confirm",io);
  assert.equal(s.journey.status,"arrived");
  assert.equal(update.mock.calls.length,1);
  assert.equal(io.events.at(-1).notices[0],"arrived");
});
test("stale and inactive sessions pause without resolving the incident",async t=>{
  const stale=fixture(),still=fixture(),io=socket();
  stale.location.capturedAt=new Date(Date.now()-120000);
  still.journey.movedAt=new Date(Date.now()-200000);
  t.mock.method(Safety,"find",()=>({cursor:()=>[stale,still]}));
  await checkStale(io);
  assert.equal(stale.gps,"stale");
  assert.equal(still.journey.failure,"inactive");
  assert.equal(stale.journey.status,"paused");
});
test("HTTP role checks reject disconnected caregivers, cross-patient reads and caregiver commands",async t=>{
  const app=express(); app.use(express.json());app.use("/api",require("../routes/homeSafetyRoutes"));
  const server=app.listen(0,"127.0.0.1");await new Promise(r=>server.once("listening",r));
  t.after(()=>server.close());
  const s=fixture();
  let role="caregiver",accepted=false;
  t.mock.method(User,"findById",()=>{const user={role,patientId:s.patientId};return {...user,select:async()=>user};});
  t.mock.method(Connection,"findOne",async()=>accepted?{}:null);
  const send=async(path,method="GET")=>fetch("http://127.0.0.1:"+server.address().port+"/api/"+path,{
    method,headers:{Authorization:"Bearer "+jwt.sign({role,userId:"test"},require("../config/jwtSecret"))}});
  assert.equal((await send(s.patientId)).status,403);
  accepted=true;
  assert.equal((await send(s.patientId+"/action","POST")).status,403);
  role="patient";
  assert.equal((await send(new Types.ObjectId())).status,403);
  assert.equal((await send(new Types.ObjectId()+"/home","PUT")).status,403);
  assert.equal((await send(s.patientId+"/home","PUT")).status,400);
});

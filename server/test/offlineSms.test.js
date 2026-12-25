const test=require("node:test");
const assert=require("node:assert/strict");
const express=require("express");
const jwt=require("jsonwebtoken");
const User=require("../models/User");
const OfflineExit=require("../models/OfflineExit");
const Patient=require("../models/Patient");
const Safety=require("../models/HomeSafety");
const Alert=require("../models/WanderingAlert");
const Connection=require("../models/CaregiverPatientConnection");

test("offline exits are scoped, idempotent, and never set the current GPS or create a live incident",async t=>{
  const app=express();
  app.use(express.json());
  app.use("/safety",require("../routes/homeSafetyRoutes"));
  const server=app.listen(0,"127.0.0.1");
  await new Promise(resolve=>server.once("listening",resolve));
  t.after(()=>server.close());
  const id="100000000000000000000001", other="200000000000000000000002";
  let account={role:"patient",patientId:id};
  t.mock.method(User,"findById",()=>({...account,select:async()=>account}));
  t.mock.method(Connection,"findOne",async()=>({status:"accepted"}));
  t.mock.method(Patient,"findById",()=>({select:async()=>({safeZone:{enabled:true},caregiverPhone:"5559999999"})}));
  t.mock.method(Safety,"findOne",()=>({select:async()=>null}));
  t.mock.method(Alert,"findOne",()=>({sort:async()=>null}));
  let links=[];
  t.mock.method(Connection,"find",filter=>{
    assert.deepEqual(filter,{patientId:id,status:"accepted"});
    return {sort:()=>({populate:async query=>{
      assert.deepEqual(query.match,{role:"caregiver"});
      return links;
    }})};
  });
  let stored;
  t.mock.method(OfflineExit,"updateOne",async (query,update,options)=>{
    assert.equal(query.patientId,id);
    if(stored && query.revision.$lt<=stored.revision){
      if(options?.upsert)throw Object.assign(Error(),{code:11000});
      return;
    }
    stored={...(stored||update.$setOnInsert),...update.$set};
  });
  t.mock.method(OfflineExit,"findOne",()=>({sort:()=>({lean:async()=>stored})}));
  const request=(patient,body)=>fetch("http://127.0.0.1:"+server.address().port+"/safety/"+patient+(body?"/offline-exits":""),{
    headers:{Authorization:"Bearer "+jwt.sign({role:account.role,userId:"test"},require("../config/jwtSecret")),"Content-Type":"application/json"},
    method:body?"POST":"GET",body:body?JSON.stringify(body):undefined
  });
  assert.equal((await (await request(id)).json()).smsCaregiver,null);
  links=[{caregiverId:{_id:other,name:"Test",phone:"+1 (202) 555-0101"}}];
  assert.equal((await (await request(id)).json()).smsCaregiver.phone,"+12025550101");
  const event={id:"12345678-0000-4000-8000-123456789012",latitude:12,longitude:77,accuracy:10,capturedAt:Date.now()-86400000,
    radius:100,distance:180,revision:2,status:"sent",attempts:1};
  assert.equal((await request(other,event)).status,403);
  assert.equal((await request(id,{...event,latitude:500})).status,400);
  for(const item of [event,event,{...event,latitude:10,revision:3,status:"delivered"},event])
    assert.equal((await request(id,item)).status,200);
  assert.equal(stored.latitude,12);
  assert.equal(stored.status,"delivered");
  account={role:"caregiver"};
  assert.equal((await request(id,event)).status,403);
  const snapshot=await (await request(id)).json();
  assert.equal(snapshot.lastOfflineExit.eventId,event.id);
  assert.equal(snapshot.event,null);
});

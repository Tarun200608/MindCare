const {test} = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const {dailyInsights,today} = require("../services/caregiverActionPlanService");
const now = Date.now();
const date = today();
const rows = scores => scores.map((accuracy,i) => ({
  gameType:"basket", mode:"basket", completed:true, difficulty:1, accuracy,
  createdAt:new Date(now-i*60000), totalQuestions:3,
}));
const view = (sessions,extra={}) => dailyInsights({sessions, available:["basket"], tasks:[], marks:[], logs:[], moods:[], now, date, ...extra});
const performance = data => view(data).find(card => card.group);

test("compares equal windows at a single difficulty and mode", () => {
  for (const [score, reason] of [[65,"Declining"],[90,"Improving"],[80,"Stable"],[40,"difficulty"]]) {
    const card = performance(rows([score,score,score,80,80,80]));
    assert.equal(card.reason,reason);
    assert.equal(card.change,score-80);
    assert.equal(card.count,6);
  }
  const mixed = rows([65,65,65,80,80,80]);
  mixed.slice(3).forEach(row=>row.difficulty=2);
  assert.equal(performance(mixed),undefined);
  mixed.forEach((row,i)=>{row.difficulty=1;row.mode=i<3?"kitchenRecall":"objectsFind";});
  assert.equal(performance(mixed),undefined);
  assert.equal(performance(rows([50,60,70,80])),undefined);
  assert.deepEqual(view([]),[]);
});

test("passive visits, mood changes and reminders use recorded evidence",()=>{
  const visits = rows([0,0,0,0,0,0]).map(row=>({...row,gameType:"music",mode:"music"}));
  const logs = [true,true,false,false].map(done=>({status:done?"completed":"missed",scheduledFor:new Date(now)}));
  const moods = ["sad","happy"].map(mood=>({mood,createdAt:new Date(now)}));
  const cards = view(visits,{moods,logs,available:["music","basket"]});
  assert.ok(!cards.some(card=>card.group));
  assert.equal(cards.find(c=>c.id==="mood").priorMood,"happy");
  assert.equal(cards.find(c=>c.id==="reminders").reason,"better");
  assert.ok(cards.some(c=>c.reason==="unused"));
  assert.ok(view([],{logs:logs.slice(2)}).some(c=>c.reason==="missed"));
  visits.forEach(r=>r.createdAt=new Date(now-8*86400000));
  assert.equal(view(visits)[0].reason,"inactive");
  visits[0].createdAt=new Date(now);
  assert.equal(view(visits)[0].reason,"reduced");
});

test("connected caregiver confirms one task, patient completes it, later sessions retain original evidence",async t=>{
  const id="aaaaaaaaaaaaaaaaaaaaaaaa", other="bbbbbbbbbbbbbbbbbbbbbbbb";
  const tasks=[], marks=[], sessions=rows([65,65,65,80,80,80]);
  const stub=(name,method,fn)=>t.mock.method(require("../models/"+name),method,fn);
  const query=data=>({select(){return this;},sort(){return this;},limit(){return this;},lean(){return data;}});
  stub("User","findById",async role=>({_id:role,role,patientId:id}));
  let connected=true;
  stub("CaregiverPatientConnection","findOne",async()=>connected?{}:null);
  stub("Patient","findById",()=>query({}));
  stub("MindActivityContent","distinct",async()=>[]);
  stub("FamiliarPerson","exists",async()=>false);
  for(const model of ["RecallItem","Reminder","GameSession","ReminderLog","MoodEntry"]) stub(model,"find",()=>query([]));
  stub("MindActivityEngagement","find",q=>query(q.patientId===id?sessions:[]));
  stub("CarePlanTask","find",q=>query(tasks.filter(r=>r.patientId===q.patientId)));
  stub("CarePlanTask","create",async task=>{
    if(tasks.some(r=>r.key===task.key))throw Object.assign(Error(),{code:11000});
    tasks.push({...task,createdAt:new Date()});
  });
  stub("DailyCarePlanCompletion","find",()=>query(marks));
  stub("DailyCarePlanCompletion","findOneAndUpdate",async(q,u)=>{marks.push(u.$setOnInsert);return marks[0];});
  const app=express();
  app.use(express.json());
  app.use("/ins",require("../routes/caregiverActionPlanRoutes"));
  app.use("/plan",require("../routes/dailyCarePlanRoutes"));
  const server=app.listen(0,"127.0.0.1");
  await new Promise(resolve=>server.once("listening",resolve));
  t.after(()=>server.close());
  function send(path,body,role="caregiver",method=body?"POST":"GET"){
    const token=jwt.sign({role,userId:role},require("../config/jwtSecret"));
    return fetch("http://127.0.0.1:"+server.address().port+path,{method,body:JSON.stringify(body),
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+token}});
  }
  const path="/ins/"+id+"/insights", items="/plan/"+id+"/items";
  const expired = jwt.sign({userId:"caregiver",role:"caregiver"}, require("../config/jwtSecret"),{expiresIn:-1});
  const rejected = await fetch("http://127.0.0.1:"+server.address().port+path,{headers:{Authorization:"Bearer "+expired}});
  assert.equal(rejected.status,401);
  const read=async()=> (await (await send(path)).json()).insights;
  const card=(await read()).find(c=>c.group);
  const draft={date,title:"Practice",instructions:"Together",time:"16:00",insightId:card.id,version:card.version};
  connected=false;
  assert.equal((await send(items,draft)).status,403);
  assert.equal((await send(path)).status,403);
  connected=true;
  assert.equal((await send(path,undefined,"patient")).status,403);
  assert.equal((await send(items,{...draft,version:"stale"})).status,409);
  const responses=await Promise.all([send(items,draft),send(items,draft)]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[201,409]);
  assert.equal(tasks.length,1);
  assert.equal((await read()).find(c=>c.group).status,"added");
  assert.deepEqual((await (await send("/ins/"+other+"/insights")).json()).insights,[]);
  const variety=(await read()).find(c=>c.id==="variety");
  assert.equal((await send(items,{date,dismiss:true,insightId:variety.id,version:variety.version})).status,201);
  assert.ok((await read()).some(c=>c.status==="dismissed"));
  const plan=(await (await send("/plan/"+id,undefined,"patient")).json()).plan;
  assert.deepEqual(plan.items.filter(r=>r.type==="custom").map(r=>r.title),["Practice"]);
  const url=items+"/"+tasks[0].key+"/complete";
  assert.equal((await send(url,{date},"caregiver","PUT")).status,403);
  assert.equal((await send(url,{date},"patient","PUT")).status,200);
  sessions.unshift({...sessions[0],createdAt:new Date(),accuracy:70});
  const saved=(await read()).find(c=>c.group);
  assert.equal(saved.status,"completed");
  assert.equal(saved.recent,65);
  assert.equal(saved.follow.accuracy,70);
});

test("MongoDB enforces one assignment per patient and day across simultaneous caregivers",
  {skip:!process.env.TEST_RECALL_MONGO}, async t=>{
  const m=require("mongoose");
  const id=()=>new m.Types.ObjectId();
  const patient=id(), first=id(), second=id(), owner=id();
  await m.connect("mongodb://127.0.0.1:27017/mindcare_insight_test_"+id(),{serverSelectionTimeoutMS:3000});
  t.after(async()=>{await m.connection.dropDatabase();await m.disconnect();});
  const Task=require("../models/CarePlanTask");
  await Task.init();
  await require("../models/Patient").collection.insertOne({_id:patient});
  await require("../models/User").collection.insertMany([first,second,owner].map((key,i)=>({
    _id:key, email:i+"@example.test",role:i===2?"patient":"caregiver",patientId:i===2?patient:null,
  })));
  await require("../models/CaregiverPatientConnection").collection.insertMany([first,second].map(caregiverId=>({
    caregiverId,patientId:patient,status:"accepted",
  })));
  await require("../models/MindActivityEngagement").collection.insertMany(
    rows([60,60,60,85,85,85]).map(row=>({...row,patientId:patient,durationSeconds:35})));
  const app=express();
  app.use(express.json());
  app.use("/ins",require("../routes/caregiverActionPlanRoutes"));
  app.use("/plan",require("../routes/dailyCarePlanRoutes"));
  const server=app.listen(0,"127.0.0.1");
  await new Promise(resolve=>server.once("listening",resolve));
  t.after(()=>server.close());
  const send=(userId,path,body,method=body?"POST":"GET")=>fetch("http://127.0.0.1:"+server.address().port+path,{
    method,body:JSON.stringify(body),headers:{"Content-Type":"application/json",Authorization:"Bearer "+
      jwt.sign({userId,role:userId===owner?"patient":"caregiver"},require("../config/jwtSecret"))},
  });
  const report=async()=> (await (await send(first,"/ins/"+patient+"/insights")).json()).insights.find(c=>c.group);
  const card=await report();
  const plan="/plan/"+patient;
  const body={insightId:card.id,version:card.version,date,title:"Practice",instructions:"Together"};
  const responses=await Promise.all([first,second].map(user=>send(user,plan+"/items",body)));
  assert.deepEqual(responses.map(r=>r.status).sort(),[201,409]);
  assert.equal(await Task.countDocuments({patientId:patient}),1);
  const task=(await (await send(owner,plan)).json()).plan.items.find(i=>i.type==="custom");
  assert.equal(task.title,"Practice");
  assert.equal((await send(owner,plan+"/items/"+task.key+"/complete",{date},"PUT")).status,200);
  assert.equal((await report()).status,"completed");
});

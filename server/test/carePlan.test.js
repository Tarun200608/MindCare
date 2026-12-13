const {test}=require("node:test");
const assert=require("node:assert/strict");
const jwt=require("jsonwebtoken");
const express=require("express");
const Task=require("../models/CarePlanTask");
const User=require("../models/User");
const Connection=require("../models/CaregiverPatientConnection");
const service=require("../services/dailyCarePlanService");

test("only connected caregivers can add and edit dated tasks",async t=>{
  let role="patient",connected=false,saved;
  t.mock.method(User,"findById",async()=>({_id:"user",role,patientId:"patient"}));
  t.mock.method(Connection,"findOne",async()=>connected?{}:null);
  t.mock.method(service,"getDailyCarePlan",async()=>({items:saved?[saved]:[]}));
  t.mock.method(Task,"findOneAndUpdate",async(filter,update)=>{saved={...filter,...update.$set,type:"custom"};});
  const app=express();
  app.use(express.json());
  app.use("/api",require("../routes/dailyCarePlanRoutes"));
  const server=app.listen(0,"127.0.0.1");
  await new Promise(r=>server.once("listening",r));
  t.after(()=>server.close());
  const send=(title,key="")=>fetch("http://127.0.0.1:"+server.address().port+"/api/patient/items"+(key?"/"+key:""),{
    method:key?"PUT":"POST",body:JSON.stringify({title,date:"2026-12-13",time:"14:30"}),
    headers:{"Content-Type":"application/json",Authorization:"Bearer "+jwt.sign({role,userId:"user"},require("../config/jwtSecret"))}
  });
  assert.equal((await send("Book")).status,403);
  role="caregiver";
  assert.equal((await send("Book")).status,403);
  connected=true;
  assert.equal((await send(" ")).status,400);
  assert.equal((await send("Book")).status,200);
  const key=saved.key;
  assert.equal((await send("Read together",key)).status,200);
  assert.equal(saved.key,key);
  assert.equal(saved.title,"Read together");
  assert.equal((await send("Wrong","unknown")).status,404);
});

test("plan counts saved basket and mood on the device day and keeps edits separate from completions", async t => {
  const query = rows => ({
    select(){return this;}, sort(){return this;}, limit(){return this;}, lean(){return rows;}
  });
  const stub = (model, method, fn) => t.mock.method(require("../models/"+model), method, fn);
  const disabledRecall = ["kitchen","objects"].flatMap(kind=>Array.from({length:24},(_,i)=>kind+i));
  stub("Patient","findById",()=>query({disabledRecall}));
  stub("MindActivityContent","distinct",async()=>[]);
  stub("FamiliarPerson","exists",async()=>null);
  for(const model of ["RecallItem","Reminder","ReminderLog","GameSession"])stub(model,"find",()=>query([]));
  const createdAt = new Date("2026-12-13T19:03:00Z");
  const basket = {gameType:"basket",mode:"basket",completed:true,createdAt,endedAt:createdAt};
  stub("MindActivityEngagement","find",()=>query([basket]));
  stub("MoodEntry","find",()=>query([{createdAt,mood:"happy"}]));
  const tasks=[], marks=[];
  stub("CarePlanTask","find",()=>query(tasks));
  stub("DailyCarePlanCompletion","find",()=>query(marks));
  const plan = (zone="Asia/Kolkata")=>service.getDailyCarePlan("patient","2026-12-14",zone);
  assert.deepEqual((await plan()).progress,{completed:2,total:2});
  assert.deepEqual((await plan("UTC")).progress,{completed:0,total:2});
  basket.completed=false;
  assert.deepEqual((await plan()).progress,{completed:1,total:2});
  tasks.push({key:"custom-walk",title:"Walk"});
  marks.push({itemKey:"custom-walk"},{itemKey:"activity-basket"});
  assert.deepEqual((await plan()).progress,{completed:3,total:3});
});

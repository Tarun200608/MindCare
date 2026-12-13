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

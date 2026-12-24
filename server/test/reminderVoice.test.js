const {test}=require("node:test");
const assert=require("node:assert/strict");
const jwt=require("jsonwebtoken");
const express=require("express");
const Reminder=require("../models/Reminder");
const User=require("../models/User");
const Connection=require("../models/CaregiverPatientConnection");

test("caregiver audio is private, replaceable and optional", async t=>{
  const app=express();
  app.use(express.json());
  app.use("/reminders",require("../routes/reminderRoutes"));
  const server=app.listen(0,"127.0.0.1");
  await new Promise(r=>server.once("listening",r));
  t.after(()=>server.close());
  let role="caregiver", patientId="sample", connected=true, saved;
  t.mock.method(User,"findById",async()=>({_id:"user",role,patientId}));
  t.mock.method(Connection,"findOne",async()=>connected?{}:null);
  t.mock.method(Reminder,"create",async data=>(saved={...data,_id:"one"}));
  t.mock.method(Reminder,"findById",async()=>saved);
  t.mock.method(Reminder,"findOne",()=>({select:async()=>saved}));
  t.mock.method(Reminder,"findByIdAndUpdate",async(id,update)=>{
    Object.assign(saved,update.$set);
    return {hasVoice:saved.hasVoice,patientId:saved.patientId};
  });
  const send=(method,path="",clip)=>{
    const headers={Authorization:"Bearer "+jwt.sign({role,userId:"user"},require("../config/jwtSecret"))};
    const details=JSON.stringify({patientId:"sample",title:"Test",scheduledTime:"14:00",type:"daily_activity",removeVoice:clip===null});
    let body;
    if(clip){
      body=new FormData();
      body.append("details",details);
      body.append("voice",new Blob([clip],{type:"audio/wav"}),"test.wav");
    }else if(method!=="GET"){headers["Content-Type"]="application/json";body=details;}
    return fetch("http://127.0.0.1:"+server.address().port+"/reminders"+path,{headers,method,body});
  };
  const wav="RIFF1234WAVEtest";
  assert.equal((await send("POST","","text")).status,400);
  const result=await send("POST","",wav);
  assert.equal(result.status,201);
  const {reminder}=await result.json();
  assert.equal(reminder.hasVoice,true);
  assert.equal(reminder.voice,undefined);
  await send("PUT","/one");
  assert.equal((await send("GET","/one/voice")).status,200);
  await send("PUT","/one",wav+"2");
  connected=false;
  assert.equal((await send("GET","/one/voice")).status,403);
  role="patient";
  assert.equal(await (await send("GET","/one/voice")).text(),wav+"2");
  assert.equal((await send("POST","",wav)).status,201);
  patientId="other";
  assert.equal((await send("POST","",wav)).status,403);
  assert.equal((await send("GET","/one/voice")).status,403);
  role="caregiver"; connected=true;
  await send("PUT","/one",null);
  assert.equal((await send("GET","/one/voice")).status,404);
});

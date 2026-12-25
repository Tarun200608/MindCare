const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Engagement = require("../models/MindActivityEngagement");
const Game = require("../models/GameSession");

test("retried offline results write and broadcast only once per patient and session",async t=>{
  const patientId="100000000000000000000001";
  const app=express();
  const events=[];
  app.set("io",{to:room=>({emit:(event,data)=>events.push({room,event,data})})});
  app.use(express.json());
  app.use("/games",require("../routes/gameRoutes"));
  app.use("/mind",require("../routes/mindActivitiesRoutes"));
  const server=app.listen(0,"127.0.0.1");
  await new Promise(resolve=>server.once("listening",resolve));
  t.after(()=>server.close());
  const account={role:"patient",patientId};
  t.mock.method(User,"findById",async()=>account);
  const scores=new Map(),engagements=new Map();
  t.mock.method(Game,"create",async data=>{
    if(scores.has(data._id)) throw Object.assign(Error(),{code:11000});
    scores.set(data._id,data);
    return data;
  });
  t.mock.method(Game,"findOne",async ({_id,patientId})=>{
    const item=scores.get(_id);
    return item?.patientId===patientId ? item : null;
  });
  t.mock.method(Engagement,"updateOne",async (filter,update,options)=>{
    assert.equal(options.upsert,true);
    const key=filter.patientId+":"+filter.sessionId;
    if(engagements.has(key))return {upsertedCount:0};
    engagements.set(key,update.$setOnInsert);
    return {upsertedCount:1};
  });
  const token=jwt.sign({userId:"u",role:"patient"},require("../config/jwtSecret"));
  const post=(path,data)=>fetch("http://127.0.0.1:"+server.address().port+path,{
    method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(data)
  });
  const score={patientId,gameType:"familyFamiliarity",score:75,accuracy:75,offlineId:"200000000000000000000000"};
  const entries=[
    ["/games/sessions",score],
    ["/mind/"+patientId+"/engagement",{sessionId:"listening-1234",mode:"music",durationSeconds:42}],
    ["/mind/"+patientId+"/recall/sessions",{sessionId:"routine-12345",mode:"guidedRoutine",difficulty:1,
      language:"hi-IN",topic:["Day","Day","Day"],routineCategory:1,totalSteps:3,stepsCompleted:3,hints:1,
      completed:true,startedAt:"2026-01-01T11:00:00Z",endedAt:"2026-01-01T11:00:35Z"}]
  ];
  for(const [path,data] of entries)for(let i=0;i<2;i++){
    const response=await post(path,data);
    assert.ok(response.ok,path+" "+response.status);
  }
  assert.equal(scores.size,1);
  assert.equal(engagements.size,2);
  assert.equal(events.length,3);
  account.patientId="300000000000000000000003";
  assert.equal((await post("/games/sessions",score)).status,403);
  assert.equal((await post("/games/sessions",{...score,patientId:account.patientId})).status,409);
});

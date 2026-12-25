const {test}=require("node:test");
const assert=require("node:assert/strict");
const jwt=require("jsonwebtoken");
const express=require("express");
const User=require("../models/User");
const Note=require("../models/VoiceNote");

test("voice notes stay with the signed-in patient across every operation",async t=>{
  const app=express();
  app.use(express.json());
  app.use("/notes",require("../routes/voiceNoteRoutes"));
  const server=app.listen(0,"127.0.0.1");
  await new Promise(r=>server.once("listening",r));
  t.after(()=>server.close());
  const id="aaaaaaaaaaaaaaaaaaaaaaaa";
  let saved,patientId="patientA",role="patient";
  const match=q=>q.patientId===saved?.patientId && q._id===id;
  t.mock.method(User,"findById",()=>({select:async()=>({role,patientId})}));
  t.mock.method(Note,"create",async data=>(saved={...data,_id:id}));
  t.mock.method(Note,"find",q=>({select:()=>({sort:()=>({lean:async()=>q.patientId===saved.patientId?[{_id:id}]:[]})})}));
  t.mock.method(Note,"findOne",q=>({select:async()=>match(q)?saved:null}));
  t.mock.method(Note,"findOneAndUpdate",(q,update)=>({select:async()=>match(q)?update.$set:null}));
  t.mock.method(Note,"deleteOne",async q=>({deletedCount:match(q)?1:0}));
  function send(path="",method="GET",body){
    const headers={Authorization:"Bearer "+jwt.sign({role,userId:"test"},require("../config/jwtSecret"))};
    if(method==="PATCH"){headers["Content-Type"]="application/json";body=JSON.stringify({title:"Changed"});}
    return fetch("http://127.0.0.1:"+server.address().port+"/notes"+path,{method,headers,body});
  }
  function upload(bytes,clientId){
    const body=new FormData();
    if(clientId) body.append("clientId",clientId);
    body.append("title","Note");
    body.append("seconds","10");
    body.append("audio",new Blob([bytes]),"note");
    return send("","POST",body);
  }
  assert.equal((await upload("bad")).status,400);
  const result=await upload("RIFF1234WAVEtest");
  assert.equal(result.status,201);
  assert.equal((await result.json()).audio,undefined);
  assert.equal(saved.patientId,"patientA");
  assert.equal(await (await send("/"+id+"/audio")).text(),"RIFF1234WAVEtest");
  assert.equal((await send("/"+id,"PATCH")).status,200);
  Note.create.mock.mockImplementation(async()=>{throw Object.assign(Error(),{code:11000});});
  assert.equal((await upload("RIFF1234WAVEtest",id)).status,201);
  assert.equal((await upload("RIFF1234WAVEother",id)).status,409);
  patientId="patientB";
  assert.equal((await upload("RIFF1234WAVEtest",id)).status,409);
  assert.deepEqual((await (await send()).json()).notes,[]);
  assert.equal((await send("/"+id+"/audio")).status,404);
  assert.equal((await send("/"+id,"PATCH")).status,404);
  assert.equal((await send("/"+id,"DELETE")).status,404);
  role="caregiver";
  assert.equal((await send()).status,403);
  role="patient";patientId="patientA";
  assert.equal((await send("/"+id,"DELETE")).status,204);
});

const {test}=require("node:test");
const assert=require("node:assert/strict");
const {session,content}=require("../routes/recallRoutes");
const speech=require("../services/recallSpeech");
const topic=["Comb","దువ్వెన","कंघी"];
const sample={mode:"objectsFind",sessionId:"random-session-1",difficulty:1,language:"te-IN",topic,
  startedAt:"2026-05-01T12:00:00Z",endedAt:"2026-05-01T12:00:45Z",totalQuestions:3,correctAnswers:1,
  answered:2,attempts:3,hints:1,skippedQuestions:1,completed:true,stepsViewed:0};
test("accuracy excludes skips, learning has no score",()=>{
  assert.equal(session(sample).accuracy,50);
  assert.throws(()=>session({...sample,correctAnswers:3}));
  assert.equal(session({...sample,mode:"kitchenLearn",totalQuestions:0,answered:0,correctAnswers:0,attempts:0,hints:0,skippedQuestions:0,stepsViewed:5}).accuracy,undefined);
});
test("routine practice stores progress without accuracy and validates the level",()=>{
  const entry={...sample,mode:"guidedRoutine",totalSteps:3,stepsCompleted:3,routineCategory:0};
  const record=session(entry);
  assert.equal(record.gameType,"routineRecall");
  assert.equal(record.stepsCompleted,3);
  assert.equal(record.accuracy,undefined);
  assert.equal(record.totalQuestions,undefined);
  assert.throws(()=>session({...entry,stepsCompleted:2}));
  assert.throws(()=>session({...entry,difficulty:3}));
  assert.throws(()=>session({...entry,routineCategory:7}));
  assert.equal(session({...entry,completed:false,stepsCompleted:2}).completed,false);
});
test("reject missing translations and invalid photos",()=>{
  const item={kind:"objects",name:topic,picture:"picture01",category:0,purpose:topic};
  assert.throws(()=>content(item,[{fieldname:"picture01",buffer:Buffer.alloc(30)}]));
  assert.throws(()=>content({...item,name:["Comb"]},[]));
});
test("local narration generates non-silent PCM in three languages",async()=>{
  for(const [i,lang] of ["en-IN","te-IN","hi-IN"].entries()){
    const wav=await speech(lang,topic[i]);
    assert.equal(wav.toString("ascii",0,4),"RIFF");
    assert.equal(wav.readUInt32LE(40),wav.length-44);
    assert.ok(wav.length>1000&&wav.subarray(44).some(x=>x));
  }
});
test("isolated MongoDB content, permissions, media, sessions and plan",{skip:!process.env.TEST_RECALL_MONGO},async t=>{
  const m=require("mongoose"),jwt=require("jsonwebtoken"),express=require("express");
  const id=()=>new m.Types.ObjectId();
  const patient=id(),other=id(),caregiver=id(),owner=id(),item=id();
  await m.connect("mongodb://127.0.0.1:27017/mindcare_recall_test_"+id(),{serverSelectionTimeoutMS:3000});
  t.after(async()=>{await m.connection.dropDatabase();await m.disconnect();});
  const Patient=require("../models/Patient");
  const User=require("../models/User");
  const Link=require("../models/CaregiverPatientConnection");
  await Patient.collection.insertOne({_id:patient});
  await User.collection.insertMany([{_id:owner,email:"a@example.test",role:"patient",patientId:patient},{_id:caregiver,email:"b@example.test",role:"caregiver"}]);
  await Link.collection.insertOne({caregiverId:caregiver,patientId:patient,status:"accepted"});
  t.mock.method(require("../sockets/socketServer"),"emitPatientEvent",async()=>{});
  const app=express();app.use(express.json());app.use(require("../routes/mindActivitiesRoutes"));
  const server=app.listen(0,"127.0.0.1");
  await new Promise(r=>server.once("listening",r));t.after(()=>server.close());
  const send=(path,role="patient",method="GET",body,p=patient)=>fetch("http://127.0.0.1:"+server.address().port+"/"+p+"/recall"+path,{
    method,headers:{Authorization:"Bearer "+jwt.sign({role,userId:role==="patient"?owner:caregiver},require("../config/jwtSecret")),
    ...(body instanceof FormData?{}:{"Content-Type":"application/json"})},body:body instanceof FormData?body:JSON.stringify(body)});
  assert.equal((await send("","caregiver","GET",undefined,other)).status,403);
  assert.equal((await send("/objects0","patient","PATCH",{enabled:false},other)).status,403);
  assert.equal((await send("/objects0","patient","PATCH",{enabled:false})).status,204);
  assert.equal((await send("/objects0","caregiver","PATCH",{enabled:false})).status,204);
  const form=new FormData();
  form.append("details",JSON.stringify({name:topic,kind:"objects",picture:"picture01",category:0,purpose:topic}));
  const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64");
  form.append("picture01",new Blob([png],{type:"image/png"}),"test.png");
  assert.equal((await send("/"+item,"caregiver","POST",form)).status,204);
  const list=await (await send("")).json();
  assert.equal(list.difficulty,1);
  assert.deepEqual(list.disabled,["objects0"]);
  assert.deepEqual(list.items[0].name,topic);
  assert.equal(list.items[0].assets,undefined);
  const path="/"+item+"/media/picture01";
  assert.equal((await send(path,"patient","GET",undefined,other)).status,403);
  assert.deepEqual(Buffer.from(await (await send(path)).arrayBuffer()),png);
  for(let i=0;i<2;i++)assert.equal((await send("/sessions","patient","POST",sample)).status,201);
  const records=await require("../models/MindActivityEngagement").find({patientId:patient});
  assert.equal(records.length,1);assert.equal(records[0].accuracy,50);
  const config={enabled:true,count:2,pairs:[0,3]};
  assert.equal((await send("/basket","patient","PUT",config)).status,403);
  assert.equal((await send("/basket","caregiver","PUT",config,other)).status,403);
  assert.equal((await send("/basket","caregiver","PUT",{...config,pairs:[9]})).status,400);
  assert.equal((await send("/basket","caregiver","PUT",config)).status,204);
  assert.deepEqual((await (await send("")).json()).basket,config);
  const basketItem=id();
  const details={kind:"basket",picture:"picture01",name:topic,category:6};
  form.set("details",JSON.stringify({...details,category:8}));
  assert.equal((await send("/"+basketItem,"caregiver","POST",form)).status,400);
  form.set("details",JSON.stringify(details));
  assert.equal((await send("/"+basketItem,"caregiver","POST",form)).status,204);
  assert.equal((await (await send("")).json()).items.find(x=>x._id===String(basketItem)).category,6);
  const sort={...sample,mode:"basket",sessionId:"basket-test-01",totalQuestions:2,skippedQuestions:0};
  assert.equal((await send("/sessions","patient","POST",sort)).status,201);
  const saved=await require("../models/MindActivityEngagement").findOne({patientId:patient,gameType:"basket"});
  assert.equal(saved.accuracy,50);
  assert.equal(saved.attempts,3);
  const practice={mode:"extendedRoutine",difficulty:3,sessionId:"routine-test-01",language:"hi-IN",
    topic,startedAt:sample.startedAt,endedAt:sample.endedAt,routineCategory:1,totalSteps:4,stepsCompleted:4,hints:1,completed:true};
  assert.equal((await send("/sessions","caregiver","POST",practice)).status,403);
  assert.equal((await send("/sessions","patient","POST",practice)).status,201);
  const stored=await require("../models/MindActivityEngagement").findOne({patientId:patient,gameType:"routineRecall"});
  assert.equal(stored.stepsCompleted,4);
  assert.equal(stored.accuracy,undefined);
  assert.equal(stored.hints,1);
  const plan=await require("../services/dailyCarePlanService").getDailyCarePlan(patient);
  assert.ok(["objects","kitchen","basket"].includes(plan.focus));
  assert.equal((await send("/"+item,"caregiver","DELETE")).status,204);
});

const Item = require("../models/RecallItem");
const Patient = require("../models/Patient");
const Engagement = require("../models/MindActivityEngagement");
const speech = require("../services/recallSpeech");
const voiceFormat = require("../services/voiceFormat");
const upload = require("multer")({limits:{files:44, fileSize:3*1024*1024, fields:1,fieldSize:64000}}).any();
const validId = id => /^[a-f0-9]{24}$/.test(id);
const languages = ["en-IN","te-IN","hi-IN"];
const check = ok => { if (!ok) throw new Error("Invalid content"); };
function labels(value) {
  check(Array.isArray(value) && value.length===3);
  return value.map(v => {
    check(typeof v==="string" && v.trim() && v.length<=180);
    return v.trim();
  });
}
function content(body,files,previous) {
  const assets = new Map();
  function asset(key, audio) {
    if (!key && audio) return "";
    check(typeof key==="string" && /^[\w-]{8,48}$/.test(key));
    let entry = previous?.assets.find(a=>a.key===key);
    const file = files.find(f=>f.fieldname===key);
    if (file) {
      const data = file.buffer;
      const prefix = data.toString("hex",0,8);
      const mime = prefix.startsWith("ffd8ff") ? "image/jpeg" : prefix==="89504e470d0a1a0a" ? "image/png"
        : data.toString("ascii",0,4)==="RIFF" && data.toString("ascii",8,12)==="WEBP" ? "image/webp" : voiceFormat(data);
      check(data.length>16 && mime);
      entry = {key,data,mime};
    }
    check(entry && entry.mime.startsWith(audio?"audio/":"image/"));
    assets.set(key,entry);
    return key;
  }
  function part(p) {
    return {name:labels(p.name),picture:asset(p.picture,false),audio:languages.map((_,i)=>asset(p.audio?.[i],true))};
  }
  const {kind,category,steps} = body;
  check(["objects","kitchen","basket"].includes(kind) && (!previous || previous.kind===kind));
  const result = {kind,...part(body)};
  if (kind!=="kitchen") {
    check(Number.isInteger(category) && category>=0 && category<(kind==="basket"?8:6));
    result.category=category;
    if(kind==="objects")result.purpose=labels(body.purpose);
  } else {
    check(Array.isArray(steps) && steps.length>=2 && steps.length<=10);
    result.steps = steps.map(part);
  }
  result.assets = [...assets.values()];
  check(result.assets.reduce((n,a)=>n+a.data.length,0)<=12*1024*1024);
  return result;
}
function session(b) {
  const {sessionId,mode,difficulty,language,startedAt,endedAt,totalQuestions,answered,correctAnswers,attempts,hints,skippedQuestions,stepsViewed,completed} = b;
  check(typeof sessionId==="string" && /^[\w-]{12,50}$/.test(sessionId));
  const routineModes=["guidedRoutine","sequenceRoutine","extendedRoutine"];
  check([...routineModes,"kitchenLearn","kitchenRecall","objectsLearn","objectsFind","basket"].includes(mode));
  check([1,2,3].includes(difficulty) && languages.includes(language) && typeof completed==="boolean");
  const durationSeconds = Math.max(1,Math.round((Date.parse(endedAt)-Date.parse(startedAt))/1000));
  check(Date.parse(endedAt)>=Date.parse(startedAt) && durationSeconds<=86400);
  if(routineModes.includes(mode)){
    const {totalSteps,stepsCompleted,routineCategory}=b;
    check(mode===routineModes[difficulty-1] && [0,1,2,3].includes(routineCategory));
    check(difficulty===3 ? [4,5].includes(totalSteps) : totalSteps===3);
    check(Number.isInteger(stepsCompleted)&&stepsCompleted>=0&&stepsCompleted<=totalSteps&&completed===(stepsCompleted===totalSteps));
    check(Number.isInteger(hints)&&hints>=0&&hints<=100000);
    return {sessionId,mode,gameType:"routineRecall",difficulty,language,topic:labels(b.topic),routineCategory,
      startedAt,endedAt,durationSeconds,totalSteps,stepsCompleted,hints,completed};
  }
  check([totalQuestions,answered,correctAnswers,attempts,hints,skippedQuestions,stepsViewed].every(n=>Number.isInteger(n)&&n>=0&&n<=100000));
  check(correctAnswers<=answered && answered<=attempts && answered+skippedQuestions<=totalQuestions);
  if(mode.endsWith("Learn")) check(!totalQuestions && !attempts && !hints && stepsViewed>0);
  else check((mode==="basket"?totalQuestions>0&&totalQuestions<=[0,3,5,8][difficulty]:totalQuestions===(difficulty===1?3:5)) && (!completed || answered+skippedQuestions===totalQuestions));
  return {sessionId,mode,gameType:mode==="basket"?"basket":mode.startsWith("kitchen")?"kitchen":"objects",difficulty,language,topic:labels(b.topic),
    startedAt,endedAt,durationSeconds,totalQuestions,answered,correctAnswers,attempts,hints,skippedQuestions,stepsViewed,completed,
    ...(answered ? {accuracy:Math.round(100*correctAnswers/answered)} : {})};
}
module.exports = (router,caregiver,patientOnly) => {
  const base = "/:patientId/recall";
  const filter = req => ({patientId:req.params.patientId,_id:req.params.id});
  router.get(base,async(req,res)=>{
    const patientId=req.params.patientId;
    const patient=await Patient.findById(patientId).select("mindActivities disabledRecall basket");
    if(!patient) return res.sendStatus(404);
    const disabled=patient.disabledRecall||[];
    const items=await Item.find({patientId,...(req.user.role==="patient" && req.query.manage!=="1"?{_id:{$nin:disabled.filter(validId)}}:{})}).lean();
    res.json({items,disabled,basket:patient.basket,difficulty:patient.mindActivities.difficulty||1});
  });
  router.put(base+"/basket",caregiver,async(req,res)=>{
    const {enabled,count,pairs}=req.body||{};
    if(typeof enabled!=="boolean"||!Number.isInteger(count)||count<0||count>8||
      !Array.isArray(pairs)||!pairs.length||pairs.length>4||new Set(pairs).size!==pairs.length||
      !pairs.every(p=>[0,1,2,3].includes(p))) return res.sendStatus(400);
    await Patient.updateOne({_id:req.params.patientId},{$set:{basket:{enabled,count,pairs}}});
    res.sendStatus(204);
  });
  router.post(base+"/speech",async(req,res)=>{
    const {language,text}=req.body||{};
    if(!languages.includes(language)||typeof text!=="string"||!text.trim()||text.length>800) return res.sendStatus(400);
    res.set("Cache-Control","no-store").type("audio/wav").send(await speech(language,text));
  });
  router.post(base+"/sessions",patientOnly,async(req,res)=>{
    let record;
    try {record=session(req.body);} catch {return res.sendStatus(400);}
    const patientId=req.params.patientId;
    const result=await Engagement.updateOne({patientId,sessionId:record.sessionId},{$setOnInsert:{patientId,...record}},{upsert:true,runValidators:true});
    if(result.upsertedCount) await require("../sockets/socketServer").emitPatientEvent(req.app.get("io"),patientId,"activity:updated",{mode:record.mode});
    res.sendStatus(201);
  });
  router.patch(base+"/:id",async(req,res)=>{
    const {id,patientId}=req.params;
    const enabled=req.body?.enabled;
    if(typeof enabled!=="boolean") return res.sendStatus(400);
    if(!/^(kitchen[0-7]|objects([0-9]|1[0-9]|2[0-3]))$/.test(id) && !(validId(id)&&await Item.exists(filter(req)))) return res.sendStatus(404);
    await Patient.updateOne({_id:patientId},{[enabled?"$pull":"$addToSet"]:{disabledRecall:id}});
    res.sendStatus(204);
  });
  router.get(base+"/:id/media/:key",async(req,res)=>{
    if(!validId(req.params.id)) return res.sendStatus(404);
    const item=await Item.findOne(filter(req)).select("+assets");
    const asset=item?.assets.find(a=>a.key===req.params.key);
    if(!asset) return res.sendStatus(404);
    res.set({"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}).type(asset.mime).send(asset.data);
  });
  router.delete(base+"/:id",async(req,res)=>{
    if(!validId(req.params.id)) return res.sendStatus(400);
    await Item.deleteOne(filter(req));
    await Patient.updateOne({_id:req.params.patientId},{$pull:{disabledRecall:req.params.id}});
    res.sendStatus(204);
  });
  router.post(base+"/:id",(req,res,next)=>{
    if(Number(req.headers["content-length"])>13*1024*1024) return res.sendStatus(413);
    upload(req,res,err=>err?res.sendStatus(400):next());
  },async(req,res)=>{
    if(!validId(req.params.id)) return res.sendStatus(400);
    const previous=await Item.findOne(filter(req)).select("+assets");
    let record;
    try {record=content(JSON.parse(req.body.details),req.files,previous);} catch {return res.sendStatus(400);}
    if(record.kind==="basket" && req.user.role!=="caregiver") return res.sendStatus(403);
    await Item.updateOne(filter(req),{$set:record},{upsert:true,runValidators:true});
    res.sendStatus(204);
  });
};
module.exports.session=session;
module.exports.content=content;

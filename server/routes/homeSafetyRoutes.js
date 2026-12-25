const express=require("express");
const mongoose=require("mongoose");
const {protect,authorizePatient}=require("../middleware/authMiddleware");
const Patient=require("../models/Patient");
const User=require("../models/User");
const Alert=require("../models/WanderingAlert");
const Safety=require("../models/HomeSafety");
const {valid}=require("../services/walkingRoute");
const {command,commit,fresh,active,running,near}=require("../services/homeSafety");
const Connection=require("../models/CaregiverPatientConnection");
const OfflineExit=require("../models/OfflineExit");
const router=express.Router();

async function smsRecipient(patientId){
  const links=await Connection.find({patientId,status:"accepted"})
    .sort({acceptedAt:-1,_id:-1})
    .populate({path:"caregiverId",select:"name phone",match:{role:"caregiver"}});
  for (const {caregiverId:person} of links) {
    const phone=person?.phone?.replace(/[\s().-]/g,"");
    if (phone && /^\+?\d{7,15}$/.test(phone))
      return {id:person._id,name:person.name,phone};
  }
  return null;
}

router.use("/:patientId",protect,authorizePatient,async(req,res,next)=>{
  const account=await User.findById(req.user.userId).select("role patientId");
  if(!account || !["patient","caregiver"].includes(account.role) || account.role!==req.user.role)
    return res.sendStatus(403);
  res.set("Cache-Control","no-store");
  next();
});
const bad=res=>res.status(400).json({success:false});
const load=patientId=>Safety.findOneAndUpdate({patientId},{$setOnInsert:{patientId}},
  {upsert:true,returnDocument:"after",setDefaultsOnInsert:true});

router.get("/:patientId",async(req,res)=>{
  const {patientId}=req.params;
  const [state,patient,event]=await Promise.all([Safety.findOne({patientId}).select("+home.photo"),
    Patient.findById(patientId).select("safeZone caregiverPhone language"),
    Alert.findOne({patientId,status:active}).sort({createdAt:-1})]);
  if(!patient) return res.sendStatus(404);
  const current=state || new Safety({patientId});
  const snapshot=current.toObject();
  if(!fresh(current) && snapshot.gps==="available") snapshot.gps="stale";
  if(snapshot.journey?.status==="near" && !near(current)) snapshot.journey.status="paused";
  const smsCaregiver=req.user.role==="patient" && patient.safeZone?.enabled
    ? await smsRecipient(patientId) : null;
  const lastOfflineExit=req.user.role==="caregiver"
    ? await OfflineExit.findOne({patientId}).sort({capturedAt:-1}).lean() : undefined;
  res.json({...snapshot, smsCaregiver,lastOfflineExit,safeZone:patient.safeZone, fallbackPhone:patient.caregiverPhone,
    event, routingConfigured:Boolean(process.env.VALHALLA_URL)});
});

router.post("/:patientId/offline-exits",async(req,res)=>{
  if(req.user.role!=="patient")return res.sendStatus(403);
  const {patientId}=req.params;
  const {id,capturedAt,latitude,longitude,accuracy,radius,distance,attempts,revision,status}=req.body||{};
  const between=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
  if(typeof id!=="string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id) ||
     !between(capturedAt,1,Date.now()+60000) || !between(latitude,-90,90) || !between(longitude,-180,180) ||
     !between(accuracy,0,25) || !between(radius,25,100000) || !between(distance,radius,21000000) ||
     !Number.isInteger(attempts) || !between(attempts,1,3) || !Number.isInteger(revision) || !between(revision,1,10) ||
     !["sending","sent","delivered","failed","no_service","undelivered"].includes(status)) return bad(res);
  const key={patientId,eventId:id};
  // Reject stale callbacks by revision. Keep the original GPS evidence immutable.
  try {
    await OfflineExit.updateOne({...key,revision:{$lt:revision}},
      {$setOnInsert:{...key,capturedAt:new Date(capturedAt),latitude,longitude,accuracy,radius,distance},
       $set:{revision,status,attempts}}, {upsert:true,runValidators:true});
  }catch(error){
    if(error.code!==11000)throw error;
    await OfflineExit.updateOne({...key,revision:{$lt:revision}},{$set:{revision,status,attempts}});
  }
  res.json({success:true});
});

router.put("/:patientId/home",async(req,res)=>{
  if(!req.body) return bad(res);
  const b=req.body || {};
  if(!valid(b) || typeof b.independent!=="boolean" ||
     !["primary","backup"].every(k=>typeof b[k]==="string" && (!b[k] || /^\+?\d{7,15}$/.test(b[k]))) ||
     !["name","address"].every(k=>typeof b[k]==="string" && b[k].length<=250) ||
     ![["staleSeconds",30,300],["wrongTurns",1,10],["inactivitySeconds",60,1800]]
       .every(([k,min,max])=>Number.isInteger(b[k]) && b[k]>=min && b[k]<=max)) return bad(res);
  if(b.photo && (typeof b.photo!=="string" || b.photo.length>90000 ||
      !/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/]+=*$/.test(b.photo))) return bad(res);
  const state=await load(req.params.patientId);
  const changed=state.home.latitude!==b.latitude || state.home.longitude!==b.longitude;
  for(const key of ["name","address","latitude","longitude","primary","backup","independent","staleSeconds","wrongTurns","inactivitySeconds"])
    state.home[key]=b[key];
  if(b.photo!==undefined) {
    state.home.photo=b.photo || null;
    state.home.hasPhoto=!!b.photo;
  }
  const notices=["settings"];
  if((changed || !b.independent) && running(state.journey)) {
    state.journey.status="paused";state.journey.route=undefined;
    notices.push("paused");
  }
  await commit(state,req.app.get("io"),notices);
  res.json({success:true});
});

router.post("/:patientId/action",async(req,res)=>{
  const {patientId}=req.params;
  const {action,eventId}=req.body || {};
  if(["shown","heard","seen","announced"].includes(action)) {
    if(!mongoose.isObjectIdOrHexString(eventId)) return bad(res);
    if((action==="seen") !== (req.user.role==="caregiver")) return res.sendStatus(403);
    const field={shown:"patientShownAt",heard:"patientAcknowledgedAt",seen:"caregiverShownAt",announced:"announcedAt"}[action];
    await Alert.updateOne({_id:eventId,patientId,status:active,[field]:null},{$set:{[field]:new Date()}});
    return res.json({success:true});
  }
  if(req.user.role!=="patient") return res.sendStatus(403);
  const state=await load(patientId);
  if(!await command(state,action,req.app.get("io"))) return res.status(409).json({success:false});
  res.json({success:true});
});

router.use((err,req,res,next)=>{
  if(res.headersSent) return next(err);
  res.status(err.name==="VersionError"?409:500).json({success:false});
});
module.exports=router;

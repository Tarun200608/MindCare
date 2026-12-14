const fs = require("node:fs");
const Device = require("../models/PushDevice");
const User = require("../models/User");
const Connection = require("../models/CaregiverPatientConnection");
const keyFile = process.env.FIREBASE_KEY_FILE || "/etc/secrets/firebase-service-account.json";
let sender;
function messaging() {
  if (sender) return sender;
  if (!fs.existsSync(keyFile)) return null;
  try {
    const {initializeApp, cert} = require("firebase-admin/app");
    const app = initializeApp({credential:cert(keyFile)}, "mindcare-push");
    sender = require("firebase-admin/messaging").getMessaging(app);
    return sender;
  } catch { console.error("Check Firebase server credentials."); return null; }
}
const allowed = (role,kind) => (role === "patient" && ["message","call","cancel","schedule"].includes(kind))
  || (["patient","caregiver"].includes(role) && ["wander","resolved"].includes(kind));

async function send(ids, data, ttlSeconds = 300) {
  const api = messaging();
  if (!api || !ids.length) return false;
  const devices = await Device.find({userId:{$in:ids}}).lean();
  const results = await Promise.all(devices.filter(d=>allowed(d.role,data.kind)).map(async device=>{
    try {
      const android = {priority:["schedule","resolved","cancel"].includes(data.kind)?"normal":"high",ttl:ttlSeconds*1000};
      await api.send({token:device.token,android,data:{...data,owner:String(device.userId)}});
      return true;
    } catch (e) {
      if (e.code === "messaging/registration-token-not-registered") {
        await Device.deleteOne({_id:device._id,token:device.token});
      } else console.warn("Android push failed",e.code || "unknown");
      return false;
    }
  }));
  return results.some(Boolean);
}
async function patientEvent(patientId,event,payload) {
  if (!messaging()) return;
  if (event === "reminder:updated" && ["created","updated","deleted"].includes(payload.action)) {
    const patient = await User.findOne({role:"patient",patientId}).select("_id");
    if (!patient) return;
    const r = payload.reminder;
    const schedule = r && r.active!==false ? {
      scheduledTime:r.scheduledTime, recurrence:r.recurrence, scheduledDate:r.scheduledDate,
      daysOfWeek:r.daysOfWeek, active:true
    } : null;
    return send([patient._id],{kind:"schedule",id:String(r?._id||payload.reminderId),
      at:String(r?.updatedAt ? +new Date(r.updatedAt):Date.now()),schedule:JSON.stringify(schedule)},86400);
  }
  if (event !== "wandering:alertCreated" && !(event==="wandering:alertUpdated" && payload.alert?.status==="resolved")) return;
  const [patient,caregivers] = await Promise.all([
    User.findOne({role:"patient",patientId}).select("_id"),
    Connection.distinct("caregiverId",{patientId,status:"accepted"})
  ]);
  const ids = patient ? [...caregivers,patient._id] : caregivers;
  return send(ids,{kind:payload.alert.status==="resolved"?"resolved":"wander",id:String(payload.alert._id)},300);
}
module.exports = {send,patientEvent,allowed,enabled:()=>Boolean(messaging())};

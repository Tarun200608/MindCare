const Safety = require("../models/HomeSafety");
const Alert = require("../models/WanderingAlert");
const { emitPatientEvent } = require("../sockets/socketServer");
const { metres, valid, walk, deviation } = require("./walkingRoute");

const active = { $in:["active","acknowledged"] };
const running = j => ["returning","near","routing"].includes(j?.status);
const fresh = state => state.gps === "available" && state.location?.capturedAt &&
  Date.now()-state.location.capturedAt.getTime() < state.home.staleSeconds*1000;
const reliable = state => fresh(state) && Number.isFinite(state.location.accuracyMeters) && state.location.accuracyMeters <= 25;
const near = state => reliable(state) && state.location.accuracyMeters <= 15 && valid(state.home) &&
  metres(state.location,state.home) <= 20;

// Keep a buffer on both sides. A noisy fix near the boundary must not close or open an incident.
function boundary(distance, radius, accuracy) {
  const margin = Math.max(5,Math.min(radius*0.4,accuracy || 5));
  if (distance > radius + margin) return "outside";
  if (distance < radius - Math.max(margin,accuracy || 0)) return "inside";
  return "uncertain";
}

async function commit(state, io, notices=[]) {
  if (notices.length) {
    state.lastNotice=notices.at(-1);
    state.noticeAt=new Date();
  }
  await state.save();
  emitPatientEvent(io,state.patientId,"safety:changed",{
    eventId:state.eventId, journeyId:state.journey?._id, notices, noticeAt:state.noticeAt,
  });
}

async function guide(state, routeProvider=walk) {
  const j=state.journey;
  const notices=[];
  if (!state.home.independent || !valid(state.home) || !reliable(state)) {
    j.status="paused";
    j.route=undefined;
    j.failure=!state.home.independent ? "disabled" : "poor";
    return ["paused"];
  }
  if (near(state)) {
    j.status="near";
    j.route=undefined;
    j.failure=undefined;
    return [];
  }
  const point=state.location;
  if (j.anchor && metres(point,j.anchor)>Math.max(12, point.accuracyMeters)) {
    j.anchor=point;
    j.movedAt=new Date();
    j.inactive=false;
  }
  if (j.route?.line) {
    const away=deviation(point,j.route.line)>Math.max(25,point.accuracyMeters*1.5);
    const reversing=metres(point,j.route.origin)>20 && metres(point,state.home)>metres(j.route.origin,state.home)+20;
    if (away && !j.offRoute) j.deviations++;
    j.offRoute=away;
    if (!away && !reversing && metres(point,j.route.origin)<Math.min(10,Math.max(3,j.route.stepMetres/2)) &&
        Date.now()-j.route.calculatedAt<20000) return [];
    if (away) notices.push("recalculating");
  }
  try {
    const previous=j.route;
    const result=await routeProvider(point,state.home);
    if (previous && !j.offRoute && result.remaining>previous.remaining+20) j.deviations++;
    if (j.deviations>=state.home.wrongTurns) {
      j.status="paused"; j.failure="wrong"; j.route=undefined;
      return ["wrong"];
    }
    j.route={...result,origin:{latitude:point.latitude,longitude:point.longitude},calculatedAt:Date.now()};
    j.status="returning"; j.failure=undefined;
  } catch {
    j.route=undefined; j.status="paused"; j.failure="noRoute";
    notices.push("noRoute");
  }
  return notices;
}

async function recordFix(patientId, location, zoneState, event, io, language) {
  const state=await Safety.findOneAndUpdate({patientId},{$setOnInsert:{patientId}},
    {upsert:true,returnDocument:"after",setDefaultsOnInsert:true});
  if (state.location?.capturedAt >= location.capturedAt) return;
  const notices=[];
  if (["en-IN","te-IN","hi-IN"].includes(language)) state.language=language;
  state.gps="available";
  state.location=location;
  if(zoneState !== "uncertain") state.zoneState=zoneState;
  if(event) {
    state.eventId=event._id;
    if(event.status==="resolved") {
      notices.push("returned"); state.zoneState="returned";
    }
  }
  if(running(state.journey)) {
    if(event) state.journey.eventId=event._id;
    state.journey.lastUpdate=location.capturedAt;
    notices.push(...await guide(state));
  }
  await commit(state,io,notices);
}

async function checkStale(io) {
  const now=Date.now();
  const candidates=Safety.find({gps:"available", $or:[
    {"location.capturedAt":{$lte:new Date(now-30000)}},
    {"journey.status":"returning","journey.inactive":{$ne:true}},
  ]}).cursor();
  for await (const state of candidates) {
    const notices=[];
    if (!fresh(state)) {
      state.gps="stale";
      notices.push("stale");
    } else if (state.journey?.status==="returning" && !state.journey.inactive &&
        now-state.journey.movedAt>state.home.inactivitySeconds*1000) {
      state.journey.inactive=true;
      notices.push("inactive");
    }
    if (notices.length) {
      if(running(state.journey)) {
        state.journey.status="paused";
        state.journey.failure=notices[0];
        state.journey.route=undefined;
      }
      try { await commit(state,io,notices); } catch(e) { if(e.name!=="VersionError") throw e; }
    }
  }
}

async function command(state, action, io) {
  const event=await Alert.findOne({patientId:state.patientId,status:active});
  const notices=[];
  const j=state.journey;
  if (action==="start") {
    if (!valid(state.home) || !state.home.independent || !reliable(state)) return false;
    state.journey={start:state.location, destination:{latitude:state.home.latitude,longitude:state.home.longitude},
      startedAt:new Date(), lastUpdate:state.location.capturedAt, eventId:event?._id,
      status:"routing", movedAt:new Date(), anchor:state.location};
    state.eventId=event?._id;
    notices.push("started",...await guide(state));
  } else if(action==="assist") {
    if(state.assistanceAt && Date.now()-state.assistanceAt<30000) return true;
    state.assistanceAt=new Date();
    if(running(j)) {j.status="paused";j.route=undefined;}
    notices.push("assist");
  } else if(action==="gpsLost") {
    if(state.gps==="unavailable") return true;
    state.gps="unavailable";
    if(running(j)) {j.status="paused";j.route=undefined;j.failure="unavailable";}
    notices.push("unavailable");
  } else if(action==="confirm" && j?.status==="near" && near(state)) {
    j.status="arrived"; j.confirmedAt=new Date(); j.route=undefined;
    if(j.eventId) await Alert.updateOne({_id:j.eventId,patientId:state.patientId},{$set:{homeArrivalAt:j.confirmedAt}});
    notices.push("arrived");
  } else if(["pause","stop"].includes(action) && (running(j) || j?.status==="paused")) {
    j.status=action==="pause"?"paused":"stopped"; j.route=undefined;j.failure=undefined;
    notices.push(j.status);
  } else return false;
  await commit(state,io,notices);
  return true;
}
module.exports={boundary,commit,recordFix,command,checkStale,fresh,reliable,near,guide,running,active};

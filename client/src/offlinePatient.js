import {API_URL} from "./api";
import {patientScope,store} from "./offlineStore";

function session(scope) {
  if (scope !== patientScope()) throw Error("Account changed");
  return {Authorization:"Bearer "+localStorage.getItem("mindset_ner_token")};
}

async function remote(scope,path,method="GET",body) {
  const headers = session(scope);
  if (typeof body === "string") headers["Content-Type"]="application/json";
  const response = await fetch(API_URL+"/api/"+path,{
    method,body,headers,cache:"no-store",signal:AbortSignal.timeout(30000)
  });
  session(scope);
  if (method==="DELETE" && response.status===404) return;
  if (!response.ok) throw Error("Sync failed: "+response.status);
  if (response.status===204) return;
  return /\/(audio|image|voice)$/.test(path) ? response.blob() : response.json();
}

const status = (scope,value) => {
  if (scope===patientScope()) window.dispatchEvent(new CustomEvent("patient-sync",{detail:value}));
};
const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,"0")).join("");
const flights = new Map();

async function upload(db,key) {
  const task = await db.get(key);
  if (!task) return;
  const {id,method,details} = task;
  if (method==="complete") {
    await remote(db.scope,"reminders/"+id+"/complete","POST",JSON.stringify(details));
    await db.write({[key]:null});
    return;
  }
  if (method==="POST") {
    const audio = await db.get("audio:"+id);
    if (!audio) throw Error("Missing recording");
    const data = new FormData();
    data.append("clientId",id);
    data.append("title",details.title);
    data.append("seconds",details.seconds);
    data.append("audio",audio,"note");
    const saved = await remote(db.scope,"voice-notes","POST",data);
    if (saved._id!==id) throw Error("Server needs offline note support");
  } else {
    await remote(db.scope,"voice-notes/"+id,method,method==="PATCH"?JSON.stringify(details):undefined);
  }
  // Acknowledge only this immutable operation. Later edits have separate keys.
  await db.write({[key]:null});
}

async function flush(scope) {
  const db = await store(scope);
  const blocked = new Set();
  for (const key of await db.keys("pending:")) {
    if (!navigator.onLine || patientScope()!==scope) break;
    const id = key.split(":").at(-1);
    if (blocked.has(id)) continue;
    try { await upload(db,key); }
    catch { blocked.add(id); }
  }
  status(scope,(await db.keys("pending:")).length ? "pending" : "");
}

export function syncPatient(scope=patientScope()) {
  if (!scope || !navigator.onLine) return;
  if (flights.has(scope)) return flights.get(scope);
  const run = () => flush(scope);
  const work = navigator.locks ? navigator.locks.request("sync:"+scope,run) : run();
  flights.set(scope,work.catch(()=>status(scope,"pending")).finally(()=>flights.delete(scope)));
  return flights.get(scope);
}

export async function completeReminder(reminder, occurrence, key) {
  const scope = patientScope();
  const id = reminder._id;
  const details = {occurrence,scheduledTime:reminder.scheduledTime,completedAt:new Date().toISOString()};
  if (!scope) return remote(scope,"reminders/"+id+"/complete","POST",JSON.stringify(details));
  const db = await store(scope);
  await db.write({
    ["pending:done:"+key]:{id,method:"complete",details},
    ["done:"+id]:key
  });
  syncPatient(scope);
}

export async function doneKeys(scope) {
  const db = await store(scope);
  return Promise.all((await db.keys("done:")).map(db.get));
}

const mediaKey = (item,kind) => "attachment:"+item._id+":"+kind+":"+(item.updatedAt||"");
export async function attachment(item,kind,signal,scope=patientScope()) {
  const path = "reminders/"+item._id+"/"+kind;
  if (!scope) return remote(scope,path);
  const db = await store(scope);
  const key = mediaKey(item,kind);
  const cached = await db.get(key);
  if (cached) return cached;
  signal?.throwIfAborted();
  const blob = await remote(scope,path);
  await db.write({[key]:blob}).catch(()=>status(scope,"media"));
  return blob;
}

export async function cacheSchedule(scope,items) {
  const db = await store(scope);
  const changes = {schedule:items};
  const keep = new Set();
  for (const item of items) {
    if (item.hasImage) keep.add(mediaKey(item,"image"));
    if (item.hasVoice) keep.add(mediaKey(item,"voice"));
  }
  for (const key of await db.keys("attachment:")) if (!keep.has(key)) changes[key]=null;
  await db.write(changes);
  for (const item of items) {
    if (!navigator.onLine || scope!==patientScope()) break;
    for (const kind of ["voice","image"]) {
      if (keep.has(mediaKey(item,kind))) {
        try { await attachment(item,kind,null,scope); }
        catch { status(scope,"media"); }
      }
    }
  }
}

export async function cachedSchedule(scope=patientScope()) {
  return scope ? (await store(scope)).get("schedule") : undefined;
}

async function noteAudio(db,id) {
  const key = "audio:"+id;
  const existing = await db.get(key);
  if (existing) return existing;
  const audio = await remote(db.scope,"voice-notes/"+id+"/audio");
  await edit(db,async()=>{
    if (await db.get("note:"+id)) await db.write({[key]:audio}).catch(()=>status(db.scope,"media"));
  });
  return audio;
}

async function localNotes(db) {
  const notes = await Promise.all((await db.keys("note:")).map(db.get));
  return notes.filter(Boolean).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
}

// Serialize metadata merges with local edits, never hold this lock for network I/O.
const edit = (db,fn) => navigator.locks ? navigator.locks.request("notes:"+db.scope,fn) : fn();

export async function refreshNotes(scope=patientScope()) {
  if (!scope || !navigator.onLine) return;
  const db = await store(scope);
  await syncPatient(scope);
  const revision = await db.get("revision");
  const {notes} = await remote(scope,"voice-notes");
  await edit(db,async()=>{
    if (revision!==await db.get("revision")) return;
    const pending = new Set((await db.keys("pending:note:")).map(key=>key.split(":").at(-1)));
    const changes = {};
    const ids = new Set(notes.map(n=>n._id));
    for (const n of await localNotes(db)) {
      if (!ids.has(n._id) && !pending.has(n._id)) {
        changes["note:"+n._id]=null;
        changes["audio:"+n._id]=null;
      }
    }
    for (const n of notes) if (!pending.has(n._id)) changes["note:"+n._id]=n;
    await db.write(changes);
  });
  window.dispatchEvent(new Event("notes-refreshed"));
  for (const n of notes) {
    if (!navigator.onLine || scope!==patientScope()) break;
    if (await db.get("note:"+n._id)) {
      try { await noteAudio(db,n._id); }
      catch { status(scope,"media"); }
    }
  }
}

export async function noteApi(path="",method="GET",body) {
  const scope = patientScope();
  if (!scope) return remote(scope,"voice-notes"+path,method,body);
  const db = await store(scope);
  const id = path.split("/")[1] || randomId();
  if (method==="GET") {
    if (path) return noteAudio(db,id);
    return {notes:await localNotes(db)};
  }
  const result = await edit(db,async()=>{
    const revision = (await db.get("revision") || 0)+1;
    const key = "pending:note:"+String(revision).padStart(16,"0")+":"+id;
    const changes = {revision};
    let note;
    if (method==="POST") {
      note = {_id:id,title:body.get("title"),seconds:Number(body.get("seconds")),createdAt:new Date().toISOString()};
      changes["audio:"+id]=body.get("audio");
    } else if (method==="PATCH") {
      note = {...await db.get("note:"+id),...JSON.parse(body)};
    } else {
      note = null;
      changes["audio:"+id]=null;
      // Cancel unsent edits. A delete still follows an in-flight or unacknowledged create.
      for (const task of await db.keys("pending:note:")) if (task.endsWith(":"+id)) changes[task]=null;
    }
    changes["note:"+id]=note;
    changes[key]={id,method,details:note};
    await db.write(changes);
    return note;
  });
  syncPatient(scope);
  return result;
}

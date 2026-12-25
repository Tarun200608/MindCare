import { Capacitor } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { API_URL } from "./api";
import { patientScope } from "./offlineStore";

const directory = Directory.Data;
const locks = new Map();
const token = () => localStorage.getItem("mindset_ner_token");
const random = () => Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,"0")).join("");
const serial = (key,run) => {
  if (navigator.locks) return navigator.locks.request(key,run);
  const job = (locks.get(key)||Promise.resolve()).catch(()=>{}).then(run);
  locks.set(key,job);
  return job.finally(()=>{if(locks.get(key)===job)locks.delete(key);});
};

export const missing = "Activity not downloaded yet. Connect to the internet to download it.";
export function missingText(language) {
  if (language==="te-IN") return "ఇంకా డౌన్‌లోడ్ కాలేదు. ఇంటర్నెట్‌కు కనెక్ట్ అవ్వండి.";
  if (language==="hi-IN") return "अभी डाउनलोड नहीं हुआ। इंटरनेट से जुड़ें।";
  return missing;
}

function account() {
  const scope = patientScope();
  if (!scope || !token()) return;
  const [user,id] = scope.split(":");
  if (![user,id].every(s=>/^[\w-]+$/.test(s))) return;
  const base = "/api/mind-activities/"+id+"/";
  const paths = {
    people:"/api/familiar-people/"+id,
    settings:base+"settings",
    music:base+"content?kind=music",
    memory:base+"content?kind=memory",
    recall:base+"recall",
    reminders:"/api/reminders/"+id
  };
  return {scope,id,base,paths,root:"mind-activities/v1/"+user+"/"+id+"/"};
}

function check(a) {
  if (a.scope!==patientScope() || !token()) throw Error("Account changed");
}
async function request(a,path,options={}) {
  check(a);
  if (!navigator.onLine) throw Error(missing);
  const response=await fetch(API_URL+path,{
    cache:"no-store",signal:AbortSignal.timeout(45000),...options,
    headers:{...options.headers,Authorization:"Bearer "+token()}
  });
  check(a);
  if (!response.ok) throw Object.assign(Error("Activity request failed"),{status:response.status});
  return response;
}

async function read(path) {
  const file=await Filesystem.readFile({directory,path,encoding:Encoding.UTF8});
  return JSON.parse(file.data);
}
const remove = path => Filesystem.deleteFile({directory,path});
async function write(path,value) {
  const from=path+"."+random()+".tmp";
  try {
    await Filesystem.writeFile({directory,path:from,recursive:true,encoding:Encoding.UTF8,data:JSON.stringify(value)});
    await Filesystem.rename({directory,from,to:path});
  } catch (error) {
    await remove(from).catch(()=>{});
    throw error;
  }
}
async function files(path) {
  try { return (await Filesystem.readdir({directory,path})).files; }
  catch (error) {
    if (/not exist|not found|missing/i.test(error.message)) return [];
    throw error;
  }
}

function media(a,part,data) {
  const items=new Map();
  for (const item of data.people || data.items || []) {
    const add = path => items.set(path,item.updatedAt || item.photo?.uploadedAt || item.createdAt || "");
    if (part==="people") {
      add("/api/familiar-people/photo/"+item._id);
      if (item.nameAudio?.mimeType) add("/api/familiar-people/name-audio/"+item._id);
    } else if (part==="recall") {
      if (item.kind==="basket" || data.disabled?.includes(item._id)) continue;
      for (const step of [item,...(item.steps || [])]) {
        for (const key of [step.picture,...(step.audio||[])]) {
          if (key && !key.includes(":")) add(a.base+"recall/"+item._id+"/media/"+key);
        }
      }
    } else {
      const base=a.base+"content/"+item._id+"/";
      if (item.hasPhoto) add(base+"photo");
      if (item.hasAudio) add(base+"audio");
    }
  }
  return items;
}

async function saveMedia(a,path,blob) {
  if (!blob.size) throw Error(missing);
  if (!Capacitor.isNativePlatform()) {
    await Filesystem.writeFile({directory,path,data:blob,recursive:true});
    return;
  }
  // Limit the amount of base64 crossing the Android bridge at once.
  const chunk=384*1024;
  for (let i=0;i<blob.size;i+=chunk) {
    check(a);
    const data=await new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result.split(",")[1]);
      reader.onerror=()=>reject(reader.error);
      reader.readAsDataURL(blob.slice(i,i+chunk));
    });
    if (i===0) await Filesystem.writeFile({directory,path,data,recursive:true});
    else await Filesystem.appendFile({directory,path,data});
  }
}

async function refreshPart(a,part) {
  const path=a.root+part+"/";
  const manifest=path+"index.json";
  return serial(manifest,async()=>{
    const response=await request(a,a.paths[part]);
    const data=await response.json();
    const old=await read(manifest).catch(()=>null);
    const assets={};
    const wanted=media(a,part,data);
    const present=new Set((await files(path.slice(0,-1))).map(f=>f.name));
    for (const [url,version] of wanted) {
      const prev=old?.assets[url];
      if (prev && prev.version===version && present.has(prev.file)) assets[url]=prev;
    }
    check(a);
    // Publish removals before fetching replacements. Never expose partial files.
    const next={data,assets};
    const changed=JSON.stringify(old)!==JSON.stringify(next);
    if (changed) await write(manifest,next);
    const retained=new Set(Object.values(assets).map(x=>x.file));
    for (const file of present) {
      if (/^[a-f0-9]{24}\.bin$/.test(file) && !retained.has(file)) await remove(path+file).catch(()=>{});
    }
    let incomplete=false;
    for (const [url,version] of wanted) {
      if (assets[url]) continue;
      check(a);
      if (!navigator.onLine) return;
      const file=random()+".bin";
      try {
        const blob=await (await request(a,url)).blob();
        await saveMedia(a,path+file,blob);
        assets[url]={file,type:blob.type,version};
        await write(manifest,next);
      } catch {
        delete assets[url];
        await remove(path+file).catch(()=>{});
        incomplete=true;
      }
    }
    check(a);
    if (changed) window.dispatchEvent(new CustomEvent("activity-cache-updated",{detail:a.paths[part]}));
    if (incomplete) throw Error(missing);
  });
}

const refreshes=new Map();
export async function refreshActivities(patientId) {
  const a=account();
  if (!a || a.id!==patientId || !navigator.onLine) return;
  if (refreshes.has(a.scope)) return refreshes.get(a.scope);
  const work=Promise.allSettled(Object.keys(a.paths).map(part=>refreshPart(a,part)))
    .then(results=>{
      if (results.some(r=>r.status==="rejected") && a.scope===patientScope())
        window.dispatchEvent(new CustomEvent("patient-sync",{detail:"media"}));
    }).finally(()=>refreshes.delete(a.scope));
  refreshes.set(a.scope,work);
  return work;
}

export async function offlineActivity(path) {
  const a=account();
  if (!a) throw Error(missing);
  const part=Object.keys(a.paths).find(key=>a.paths[key]===path);
  if (part) {
    const {data}=await read(a.root+part+"/index.json").catch(()=>{throw Error(missing);});
    check(a);
    return Response.json(data);
  }
  for (const name of ["people","music","memory","recall"]) {
    const root=a.root+name+"/";
    const entry=(await read(root+"index.json").catch(()=>null))?.assets[path];
    if (!entry) continue;
    const {data}=await Filesystem.readFile({directory,path:root+entry.file}).catch(()=>{throw Error(missing);});
    check(a);
    if (data instanceof Blob) return new Response(data);
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
    return new Response(bytes,{headers:{"Content-Type":entry.type}});
  }
  throw Error(missing);
}

function destination(a,kind) {
  return {game:"/api/games/sessions",recall:a.base+"recall/sessions",engagement:a.base+"engagement"}[kind];
}

async function deliver(a,path,entry) {
  const endpoint=destination(a,entry.kind);
  if (!endpoint || (entry.kind==="game" && entry.body.patientId!==a.id)) throw Error("Invalid patient result");
  await request(a,endpoint,{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify(entry.body)
  });
  await remove(path);
}

export async function saveActivityResult(patientId,kind,payload) {
  const a=account();
  if (!a || a.id!==patientId) throw Error("Invalid patient account");
  const id=payload.sessionId || random();
  if (!/^[\w-]{12,50}$/.test(id)) throw Error("Invalid session");
  const body=kind==="game" ? {...payload,offlineId:id,playedOffline:!navigator.onLine || payload.playedOffline,synced:true}
    : {...payload,sessionId:id};
  // Use the same denominator as recallRoutes. Learning and routines are unscored.
  if (kind==="recall" && body.answered>0)
    body.accuracy=Math.round(100*body.correctAnswers/body.answered);
  const path=a.root+"pending/"+kind+"-"+id+".json";
  const entry={kind,body};
  await write(path,entry);
  if (!navigator.onLine) return false;
  return serial(a.root+"send",async()=>{
    try {
      await deliver(a,path,entry);
      return true;
    } catch {
      window.dispatchEvent(new CustomEvent("patient-sync",{detail:"pending"}));
      return false;
    }
  });
}

export async function flushActivities(patientId) {
  const a=account();
  if (!a || a.id!==patientId || !navigator.onLine) return;
  return serial(a.root+"send",async()=>{
    const folder=a.root+"pending";
    let pending=false;
    for (const {name} of await files(folder)) {
      if (!name.endsWith(".json")) continue;
      if (!navigator.onLine || patientScope()!==a.scope) return;
      const path=folder+"/"+name;
      try { await deliver(a,path,await read(path)); }
      catch { pending=true; }
    }
    if (pending) window.dispatchEvent(new CustomEvent("patient-sync",{detail:"pending"}));
  });
}

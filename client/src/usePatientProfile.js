import {useCallback,useEffect,useRef,useState} from "react";
import {API_URL} from "./api";
import {patientScope,store} from "./offlineStore";

// Only retain the fields displayed by the patient screens.
const fields = ["_id","name","age","gender","language","patientCode","difficultyLevel","isActive",
  "caregiverName","caregiverPhone","connectedCaregiverName","connectedCaregiverPhone","profilePhotoUpdatedAt"];
const snapshot = patient => Object.fromEntries(fields.map(field=>[field,patient[field]]));
const cacheFailure = () => window.dispatchEvent(new CustomEvent("patient-sync",{detail:"media"}));

export function emergencyNumber(patient) {
  return [patient?.caregiverPhone,patient?.connectedCaregiverPhone]
    .map(value=>String(value??"").replace(/[\s().-]/g,""))
    .find(number=>/^\+?\d{7,15}$/.test(number)) || null;
}

const photos = new Map();
export async function patientPhoto(id,version,token) {
  const scope = patientScope();
  const own = scope && scope.split(":")[1]===String(id);
  const key = JSON.stringify([scope,id,version]);
  if (own && photos.has(key)) return photos.get(key);
  const load = async () => {
    const db = own ? await store(scope).catch(()=>null) : null;
    if (db && await db.get("profilePhotoVersion").catch(()=>null)===version) {
      const blob=await db.get("profilePhoto").catch(()=>null);
      if (blob) return blob;
    }
    if (!navigator.onLine || token!==localStorage.getItem("mindset_ner_token")) return;
    const response=await fetch(API_URL+"/api/patients/"+id+"/profile-photo",{
      headers:{Authorization:"Bearer "+token},signal:AbortSignal.timeout(15000),cache:"no-store"
    });
    if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) return;
    const blob=await response.blob();
    if (db && scope===patientScope() && (await db.get("profile"))?.profilePhotoUpdatedAt===version)
      await db.write({profilePhoto:blob,profilePhotoVersion:version}).catch(cacheFailure);
    return blob;
  };
  if (!own) return load();
  const pending=load().finally(()=>photos.delete(key));
  photos.set(key,pending);
  return pending;
}

export function usePatientProfile(id,visible) {
  const scope=id ? patientScope() : null;
  const token=id && localStorage.getItem("mindset_ner_token");
  const [state,setState]=useState(null);
  const [revision,setRevision]=useState(0);
  const refresh=useCallback(()=>setRevision(value=>value+1),[]);
  const request=useRef(null);
  const current=state?.id===id && state?.scope===scope ? state : null;
  const patient=current?.patient;

  const publish=useCallback(async (value,photo)=>{
    if (!id || !token || (scope && scope.split(":")[1]!==String(id)) || token!==localStorage.getItem("mindset_ner_token") || scope!==patientScope()) return;
    const data=snapshot(value);
    setState({id,scope,patient:data,offline:false});
    if (!scope) return;
    try {
      const db=await store(scope);
      const changes={profile:data};
      if (photo || !data.profilePhotoUpdatedAt) {
        changes.profilePhoto=photo || null;
        changes.profilePhotoVersion=data.profilePhotoUpdatedAt || null;
      }
      await db.write(changes);
      if (!photo && data.profilePhotoUpdatedAt)
        await patientPhoto(id,data.profilePhotoUpdatedAt,token);
    } catch { cacheFailure(); }
  },[id,scope,token]);

  useEffect(()=>{
    if (!id || !token) { setState(null); return; }
    const controller=new AbortController();
    request.current=controller;
    const valid=()=>!controller.signal.aborted && token===localStorage.getItem("mindset_ner_token") && scope===patientScope();
    async function load() {
      const db=scope ? await store(scope).catch(()=>null) : null;
      const saved=await db?.get("profile").catch(()=>null);
      if (!valid()) return;
      if (saved) setState(previous=>previous?.id===id && previous.scope===scope && previous.patient
        ? previous : {id,scope,patient:saved,offline:true});
      try {
        if (!navigator.onLine) throw Error();
        const response=await fetch(API_URL+"/api/patients/"+id,{
          headers:{Authorization:"Bearer "+token},cache:"no-store",
          signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])
        });
        if (!valid()) return;
        if ([401,403,404].includes(response.status)) {
          setState({id,scope,patient:null,offline:false});
          await db?.write({profile:null,profilePhoto:null,profilePhotoVersion:null});
          return;
        }
        if (!response.ok) throw Error();
        const {patient:data}=await response.json();
        if (!data || String(data._id)!==String(id)) throw Error();
        if (valid()) await publish(data);
      } catch {
        if (valid()) setState(previous=>({id,scope,offline:true,
          patient:previous?.id===id && previous.scope===scope ? previous.patient || saved : saved}));
      }
    }
    load();
    window.addEventListener("online",refresh);
    window.addEventListener("offline",refresh);
    window.addEventListener("focus",refresh);
    const timer=setInterval(()=>{
      if (!document.hidden && navigator.onLine) refresh();
    },60000);
    return ()=>{
      clearInterval(timer);
      controller.abort();
      window.removeEventListener("online",refresh);
      window.removeEventListener("offline",refresh);
      window.removeEventListener("focus",refresh);
    };
  },[id,scope,token,visible,revision,refresh,publish]);

  const save=(changes,photo)=>{
    request.current?.abort();
    return publish({...patient,...changes},photo);
  };
  return {patient,phone:emergencyNumber(patient),loading:!current && !!token,
    offline:current?.offline || !navigator.onLine,refresh,save};
}

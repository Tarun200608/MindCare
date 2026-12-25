import {createContext,useContext,useEffect,useState,useCallback,useRef} from "react";
import {Capacitor,registerPlugin} from "@capacitor/core";
import {request} from "./useSafety";
import {pick} from "./words";

const plugin=registerPlugin("WanderingSms");
const available=Capacitor.getPlatform()==="android" && Capacitor.isPluginAvailable("WanderingSms");
const SmsContext=createContext(null);
export function stopOfflineSms(){
  if(available) plugin.stop({logout:true}).catch(()=>console.warn("SMS safety stop failed"));
}

export function SmsProvider({id,state,children}){
  const [status,setStatus]=useState(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const syncing=useRef(false);
  const zone=state?.safeZone;
  const recipient=zone?.enabled ? state.smsCaregiver : null;
  const configure=useCallback(async()=>{
    await plugin.configure({patient:id,fresh:Boolean(state && navigator.onLine),
      phone:recipient?.phone,caregiver:recipient?.id,
      latitude:zone?.latitude,longitude:zone?.longitude,radius:zone?.radiusMeters,
      outside:Boolean(state?.event)});
  },[id,state,recipient,zone]);

  const poll=useCallback(async()=>{
    const result=await plugin.status({patient:id});
    setStatus(result);
    if(syncing.current || !navigator.onLine || !result.pending?.length)return;
    syncing.current=true;
    try {
      for(const event of result.pending){
        if(!navigator.onLine || JSON.parse(localStorage.getItem("mindset_ner_user")||"null")?.patientId!==id)break;
        try {
          await request("home-safety/"+id+"/offline-exits",event);
          await plugin.acknowledge({patient:id,id:event.id,revision:event.revision});
        } catch {break;} // Keep the report until a confirmed server response.
      }
    } finally { syncing.current=false; }
  },[id]);
  useEffect(()=>{
    if(!available)return;
    const refresh=()=>poll().catch(()=>setError("Unable to check SMS safety"));
    configure().then(refresh).catch(()=>setError("Unable to load SMS settings"));
    const timer=setInterval(refresh,10000);
    window.addEventListener("online",refresh);
    window.addEventListener("focus",refresh);
    return ()=>{
      clearInterval(timer);
      window.removeEventListener("online",refresh);
      window.removeEventListener("focus",refresh);
    };
  },[configure,poll]);

  async function toggle(){
    setBusy(true);
    setError("");
    try {
      if(status?.enabled) await plugin.stop({});
      else {
        await configure();
        await plugin.enable({patient:id});
      }
      await poll();
    } catch(e){setError(e.message);}
    finally{setBusy(false);}
  }
  return <SmsContext.Provider value={available?{status,recipient,busy,toggle,error}:null}>
    {children}
  </SmsContext.Provider>;
}

export function smsLabel(status){
  return ({sending:"Send requested, outcome unknown",sent:"Sent, delivery unconfirmed",delivered:"Delivered",
    failed:"Send failed",no_service:"No cellular service",undelivered:"Delivery failed"})[status] || "Unknown";
}

export function SmsSettings({language}){
  const sms=useContext(SmsContext);
  if(!sms)return null;
  const {status,recipient,busy,toggle,error}=sms;
  const l=(...args)=>pick(language,...args);
  return <section className="profile-info-card" style={{marginBlock:16}}>
    <h3>{l("Offline wandering SMS","ఆఫ్‌లైన్ భద్రతా SMS","ऑफ़लाइन सुरक्षा SMS")}</h3>
    <p>{status?.enabled ? "Approved number: "+status.phone : recipient
      ? recipient.name+" · "+recipient.phone
      : "Connect to the internet, enable a safe zone and link a caregiver with a phone number."}</p>
    <p>Uses precise GPS in the background. Without internet, a confirmed exit sends your location by SMS. Cellular service is required. Charges may apply.</p>
    {status?.enabled && <p role="status">{!status.gps?"Turn on GPS":status.running?"Monitoring active":"Monitoring paused. Check location and SMS permissions."}</p>}
    <button type="button" className="workspace-outline" disabled={busy || !status || (!status.enabled && !recipient)}
      onClick={toggle}>{status?.enabled?l("Stop SMS alerts","SMS ఆపండి","SMS बंद करें"):l("Enable SMS alerts","SMS ప్రారంభించండి","SMS चालू करें")}</button>
    {status?.latest && <p role="status">Last alert · {new Date(status.latest.capturedAt).toLocaleString(language)} · {smsLabel(status.latest.status)} · Attempts {status.latest.attempts}</p>}
    {error && <p role="alert">{error}</p>}
  </section>;
}

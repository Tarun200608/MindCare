import {useCallback,useEffect,useRef,useState} from "react";
import {API_URL} from "../api";
import {socket} from "../socket";

export async function request(path,body,method="POST"){
  const multipart=body instanceof FormData;
  const response=await fetch(API_URL+"/api/"+path,{
    method:body?method:"GET",signal:AbortSignal.timeout(12000),cache:"no-store",
    headers:{Authorization:"Bearer "+localStorage.getItem("mindset_ner_token"),...(body && !multipart?{"Content-Type":"application/json"}:{})},
    body:multipart?body:body?JSON.stringify(body):undefined,
  });
  if(!response.ok) throw Error("request");
  return response.json();
}
export function useSafety(patientId){
  const [snapshot,setSnapshot]=useState(null);
  const [fault,setFault]=useState("");
  const [tick,setTick]=useState(()=>Date.now());
  const version=useRef(0);
  const reload=useCallback(async()=>{
    if(!patientId)return;
    const n=++version.current;
    if(!navigator.onLine){setFault('offline');setSnapshot(null);return;}
    try{
      const data=await request("home-safety/"+patientId);
      if(n===version.current){setSnapshot(data);setTick(Date.now());setFault("");}
    }catch{
      if(n===version.current){setFault(navigator.onLine?"failure":"offline");setSnapshot(null);}
    }
  },[patientId]);
  useEffect(()=>{
    if(!patientId)return;
    const onEvent=e=>{if(String(e.patientId)===String(patientId))reload();};
    const events=["safety:changed","wandering:alertCreated","wandering:alertUpdated"];
    events.forEach(e=>socket.on(e,onEvent));
    socket.on("connect",reload);
    const refresh=["focus","online","offline"];
    refresh.forEach(e=>window.addEventListener(e,reload));
    reload();
    const timer=setInterval(reload,20000);
    const clock=setInterval(()=>setTick(Date.now()),3000);
    return ()=>{
      version.current++;clearInterval(timer);clearInterval(clock);
      events.forEach(e=>socket.off(e,onEvent));socket.off("connect",reload);
      refresh.forEach(e=>window.removeEventListener(e,reload));
    };
  },[patientId,reload]);
  const state=String(snapshot?.patientId)===String(patientId)?snapshot:null;
  const age=tick-new Date(state?.location?.capturedAt).getTime();
  const fresh=state?.gps==="available" && age<(state?.home?.staleSeconds||90)*1000;
  const gps=fresh?"available":state?.gps==="available"?"stale":state?.gps||"unavailable";
  const action=useCallback(async(action,eventId)=>{
    await request("home-safety/"+patientId+"/action",{action,eventId});
    await reload();
  },[patientId,reload]);
  return {state,reload,action,gps,fault,fresh};
}

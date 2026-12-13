import {useEffect,useRef} from "react";
import {Capacitor} from "@capacitor/core";
import {Geolocation} from "@capacitor/geolocation";
import {request} from "../safety/useSafety";

const options={enableHighAccuracy:true,maximumAge:0,timeout:15000};
// One foreground watcher for caregiver safety monitoring.
export default function PatientSafetyMonitor({patientId, enabled, language, retry, onFix, onError}){
  const callbacks=useRef();
  useEffect(()=>{ callbacks.current={onFix,onError,language}; });
  useEffect(()=>{
    if(!enabled || !patientId)return;
    let disposed=false, watch, last=0, busy=false, sentError=false;
    const native=Capacitor.isNativePlatform();

    function fail(error){
      if(disposed)return;
      callbacks.current.onError(error?.code===1 || error?.code==="OS-PLUG-GLOC-0003"?"denied":"unavailable");
      if(!sentError){
        sentError=true;
        request("home-safety/"+patientId+"/action",{action:"gpsLost"}).catch(()=>{sentError=false;});
      }
    }
    let pending, flush, lastAccuracy=Infinity;
    async function report(position){
      if(disposed)return;
      if(!position || Date.now()-position.timestamp>30000)return fail();
      const accuracyNow=position.coords.accuracy;
      const improved=(lastAccuracy>25 && accuracyNow<=25)||(lastAccuracy>15 && accuracyNow<=15);
      if(busy || (!improved && Date.now()-last<3500)){
        if(!pending || position.timestamp>=pending.timestamp)pending=position;
        if(!busy){
          clearTimeout(flush);
          flush=setTimeout(()=>report(pending),Math.max(1,3500-(Date.now()-last)));
        }
        return;
      }
      clearTimeout(flush);
      pending=null;
      lastAccuracy=accuracyNow;
      last=Date.now();busy=true;
      const {latitude,longitude,accuracy}=position.coords;
      try{
        const data=await request("wandering/"+patientId+"/location",{
          latitude,longitude,accuracyMeters:accuracy,capturedAt:new Date(position.timestamp).toISOString(),language:callbacks.current.language,
        });
        if(!disposed && !data.ignored){sentError=false;callbacks.current.onFix(data,position);}
      }catch{if(!disposed)callbacks.current.onError(navigator.onLine?"failure":"offline");}
      finally{busy=false;if(pending && !disposed)report(pending);}
    }
    async function begin(){
      if(native){
        let result=await Geolocation.checkPermissions();
        if(result.location!=="granted") result=await Geolocation.requestPermissions({permissions:["location"]});
        if(disposed)return;
        if(result.location!=="granted")return fail({code:1});
        watch=await Geolocation.watchPosition(options,(p,e)=>e?fail(e):report(p));
        if(disposed)await Geolocation.clearWatch({id:watch});
      }else if(navigator.geolocation){
        watch=navigator.geolocation.watchPosition(report,fail,options);
      }else fail();
    }
    begin().catch(fail);
    function refresh(event){
      if(document.hidden || busy || disposed || sentError || (!event && Date.now()-last<12000))return;
      if(native)Geolocation.getCurrentPosition(options).then(report).catch(fail);
      else navigator.geolocation?.getCurrentPosition(report,fail,options);
    }
    const timer=setInterval(refresh,15000);
    window.addEventListener("online",refresh);
    document.addEventListener("visibilitychange",refresh);
    return ()=>{
      disposed=true;clearTimeout(flush);clearInterval(timer);
      window.removeEventListener("online",refresh);
      document.removeEventListener("visibilitychange",refresh);
      if(watch!=null){
        if(native)Geolocation.clearWatch({id:watch}).catch(()=>{});
        else navigator.geolocation?.clearWatch(watch);
      }
    };
  },[patientId,enabled,retry]);
  return null;
}

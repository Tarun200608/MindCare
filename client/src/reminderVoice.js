import {attachment} from "./offlinePatient";
import { API_URL } from "./api";

export async function fetchVoice(id, signal) {
  const result = await fetch(API_URL+"/api/reminders/"+encodeURIComponent(id)+"/voice", {
    signal, cache:"no-store",
    headers:{Authorization:"Bearer "+localStorage.getItem("mindset_ner_token")}
  });
  if (!result.ok) throw Error("Recording unavailable");
  return result.blob();
}

// One player per five-minute window. Reuse its audio between announcements.
export function voicePlayer(item) {
  const controller = new AbortController();
  let audio, url;
  function stop(){
    controller.abort();
    audio?.pause();
    if(url) URL.revokeObjectURL(url);
  }
  async function play(){
    const signal=controller.signal;
    if(!audio){
      const blob=await attachment(item,"voice",AbortSignal.any([signal,AbortSignal.timeout(8000)]));
      if(signal.aborted)return;
      url=URL.createObjectURL(blob);
      audio=new Audio(url);
    }
    if(signal.aborted)return;
    audio.currentTime=0;
    await new Promise((resolve,reject)=>{
      const finish=(error)=>{
        clearTimeout(timer);
        audio.onended=audio.onerror=audio.onplaying=null;
        signal.removeEventListener("abort",cancel);
        error?reject(error):resolve();
      };
      const cancel=()=>finish();
      const fail=()=>finish(Error("Audio unavailable"));
      const timer=setTimeout(fail,8000);
      signal.addEventListener("abort",cancel,{once:true});
      audio.onended=cancel;
      audio.onerror=fail;
      audio.onplaying=()=>clearTimeout(timer);
      audio.play().catch(fail);
    });
  }
  return {play,stop};
}

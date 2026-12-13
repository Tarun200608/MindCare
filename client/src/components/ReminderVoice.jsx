import {useEffect,useRef,useState} from "react";
import {fetchVoice} from "../reminderVoice";
import {pick} from "../safety/words";
import {WorkspaceIcon as Icon} from "./WorkspaceShell";

export default function ReminderVoice({existing,value,onChange,onBusy,language,disabled,nameClip=false}){
  const l=(...args)=>pick(language,...args);
  const recorder=useRef(null);
  const [phase,setPhase]=useState("");
  const [preview,setPreview]=useState("");
  const [error,setError]=useState("");
  const file=useRef(null);
  const alive=useRef(false);
  const unavailable=l("Can't play this recording. Choose another file.","ఈ ఆడియో ప్లే కావడం లేదు. మరో ఫైల్ ఎంచుకోండి.","ऑडियो नहीं चल रहा है। दूसरी फ़ाइल चुनें।");
  const saved=value===undefined && existing?.hasVoice ? existing._id : null;
  useEffect(()=>{
    alive.current=true;
    return ()=>{
      alive.current=false;
      recorder.current?.stream.getTracks().forEach(t=>t.stop());
      clearTimeout(recorder.current?.timer);
    };
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    let url;
    setPreview("");
    setError("");
    if(saved||value){
      (saved?fetchVoice(saved,controller.signal):Promise.resolve(value)).then(blob=>{
        if(controller.signal.aborted)return;
        url=URL.createObjectURL(blob);
        setPreview(url);
      }).catch(()=>{if(!controller.signal.aborted)setError(unavailable);});
    }
    return ()=>{controller.abort();if(url)URL.revokeObjectURL(url);};
  },[value,saved,unavailable]);

  function choose(blob){
    if(!blob)return;
    if(!blob.size || blob.size>5242880){
      setError(l("Choose audio up to 5 MB.","5 MB లోపు ఆడియో ఎంచుకోండి.","5 MB तक की ऑडियो चुनें।"));
      return;
    }
    setError("");
    onChange(blob);
  }
  async function record(){
    if(recorder.current){recorder.current.stop();return;}
    setError("");setPhase("starting");onBusy(true);
    let stream;
    const fail=()=>{
      stream?.getTracks().forEach(t=>t.stop());
      if(!alive.current)return;
      setError(l("Check microphone access or upload audio.","మైక్ అనుమతి ఇవ్వండి లేదా ఆడియో ఎంచుకోండి.","माइक की अनुमति दें या ऑडियो चुनें।"));
      recorder.current=null;setPhase("");onBusy(false);
    };
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(!alive.current){stream.getTracks().forEach(t=>t.stop());return;}
      const r=new MediaRecorder(stream);
      const parts=[];
      recorder.current=r;
      r.ondataavailable=e=>parts.push(e.data);
      r.onerror=fail;
      r.onstop=()=>{
        clearTimeout(r.timer);
        stream.getTracks().forEach(t=>t.stop());
        if(!alive.current || recorder.current!==r)return;
        recorder.current=null;onBusy(false);setPhase("");
        choose(new Blob(parts,{type:r.mimeType.split(";")[0]}));
      };
      r.start();
      setPhase("recording");
      r.timer=setTimeout(()=>{if(r.state==="recording")r.stop();},60000);
    }catch{fail();}
  }
  return <fieldset className="rm-voice" disabled={disabled}>
    <legend>{nameClip ? l("Name audio","పేరు ఆడియో","नाम की ऑडियो") : l("Your voice (optional)","మీ గొంతు (ఐచ్ఛికం)","आपकी आवाज़ (वैकल्पिक)")}</legend>
    <p>{nameClip ? l("Record up to 1 minute or upload up to 5 MB.","ఒక నిమిషం వరకు రికార్డ్ చేయండి లేదా 5 MB వరకు అప్‌లోడ్ చేయండి.","1 मिनट तक रिकॉर्ड करें या 5 MB तक अपलोड करें।") : l("Record up to 1 minute or upload audio up to 5 MB. Leave empty for automatic speech.","ఒక నిమిషం రికార్డ్ చేయండి లేదా 5 MB వరకు ఆడియో ఎంచుకోండి. ఖాళీగా ఉంచితే ఆటోమేటిక్ వాయిస్ వినిపిస్తుంది.","1 मिनट तक रिकॉर्ड करें या 5 MB तक ऑडियो चुनें। खाली रखने पर स्वचालित आवाज़ सुनाई देगी।")}</p>
    <div>
      <button type="button" disabled={phase==="starting"} onClick={record}>
        <Icon name={phase?"pause":"microphone"}/>{phase==="recording"?l("Stop recording","ఆపండి","रिकॉर्डिंग रोकें"):l(nameClip ? "Record Voice" : "Record voice","రికార్డ్ చేయండి","रिकॉर्ड करें")}</button>
      <button type="button" disabled={!!phase} onClick={()=>file.current.click()}>{l(nameClip ? "Upload Audio" : "Upload audio","ఆడియో ఎంచుకోండి","ऑडियो चुनें")}</button>
      <input ref={file} hidden type="file" accept=".mp3,.ogg,.webm,.wav,.m4a,audio/mp4" onChange={e=>{choose(e.target.files[0]);e.target.value="";}}/>
      {(value||saved)&&<button type="button" disabled={!!phase} onClick={()=>onChange(null)}>{l("Remove audio","తొలగించండి","ऑडियो हटाएँ")}</button>}
    </div>
    {preview && !phase && <audio controls src={preview} onError={()=>setError(unavailable)}/>}
    {error && <p role="alert">{error}</p>}
  </fieldset>;
}

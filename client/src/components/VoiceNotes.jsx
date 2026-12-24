import {useEffect,useRef,useState} from "react";
import {API_URL} from "../api";
import {pick} from "../safety/words";
import {getUIText} from "../uiTranslations";
import {WorkspaceIcon as Icon} from "./WorkspaceShell";
import "./VoiceNotes.css";

async function api(path="",method="GET",body){
  const headers={Authorization:"Bearer "+localStorage.getItem("mindset_ner_token")};
  if(method==="PATCH") headers["Content-Type"]="application/json";
  const result=await fetch(API_URL+"/api/voice-notes"+path,{
    method,body,headers,cache:"no-store",signal:AbortSignal.timeout(30000)
  });
  if(!result.ok)throw Error();
  if(result.status===204)return;
  return path.endsWith("/audio")?result.blob():result.json();
}
const duration=n=>Math.floor(n/60)+":"+String(n%60).padStart(2,"0");

export default function VoiceNotes({language,onAudioBusy}){
  const l=(...args)=>pick(language,...args);
  const t=key=>getUIText(language,key);
  const [notes,setNotes]=useState([]);
  const [pending,setPending]=useState(true);
  const [all,setAll]=useState(false);
  const [edit,setEdit]=useState(null);
  const [draft,setDraft]=useState(null);
  const [phase,setPhase]=useState("");
  const [elapsed,setElapsed]=useState(0);
  const [playing,setPlaying]=useState("");
  const [error,setError]=useState("");
  const preview=useRef(null), micRequest=useRef(0);
  const recorder=useRef(null), player=useRef(null), alive=useRef(false), version=useRef(0);
  const title=l("Voice Notes","వాయిస్ నోట్స్","वॉइस नोट्स");
  const fallback=l("Voice note","వాయిస్ నోట్","वॉइस नोट");
  const failed=l("Please try again.","మళ్లీ ప్రయత్నించండి.","फिर कोशिश करें।");
  const micError=l("Allow microphone access and try again.","మైక్రోఫోన్ అనుమతి ఇచ్చి మళ్లీ ప్రయత్నించండి.","माइक की अनुमति दें और फिर कोशिश करें।");
  const audioBusy = Boolean(phase || playing || draft);
  useEffect(() => {
    onAudioBusy?.(audioBusy);
    return () => onAudioBusy?.(false);
  }, [audioBusy, onAudioBusy]);
  const busy=phase==="saving";
  function stamp(date){
    const d=new Date(date),now=new Date();
    const same=day=>day.toDateString()===d.toDateString();
    const day=same(now)?l("Today","ఈరోజు","आज"):same(new Date(now.setDate(now.getDate()-1)))?
      l("Yesterday","నిన్న","कल"):d.toLocaleDateString(language,{dateStyle:"medium"});
    return day+", "+d.toLocaleTimeString(language,{hour:"numeric",minute:"2-digit"});
  }
  async function load(){
    const id=++version.current;
    setPending(true);setError("");
    try{
      const result=await api();
      if(id===version.current)setNotes(result.notes||[]);
    }catch{if(id===version.current)setError(failed);}
    finally{if(id===version.current)setPending(false);}
  }
  function silence(){
    const current=player.current;
    player.current=null;
    current?.audio?.pause();
    if(current?.url)URL.revokeObjectURL(current.url);
    if(alive.current)setPlaying("");
  }
  useEffect(()=>{
    alive.current=true;
    load();
    const interrupt=()=>{
      silence();
      preview.current?.pause();
      micRequest.current++;
      setPhase(p=>p==="waiting"?"":p);
      if(recorder.current?.state==="recording")recorder.current.stop();
    };
    window.addEventListener("mindset-ner:release-microphone",interrupt);
    return ()=>{
      alive.current=false;
      version.current++;
      window.removeEventListener("mindset-ner:release-microphone",interrupt);
      silence();
      const r=recorder.current;
      recorder.current=null;
      clearInterval(r?.timer);
      r?.stream.getTracks().forEach(track=>track.stop());
    };
  },[]);
  useEffect(()=>()=>{if(draft?.url)URL.revokeObjectURL(draft.url);},[draft]);

  async function play(id){
    silence();
    if(id===playing)return;
    setError("");setPlaying(id);
    const current={};
    player.current=current;
    const fail=()=>{if(player.current===current){silence();setError(failed);}};
    try{
      const blob=await api("/"+id+"/audio");
      if(player.current!==current)return;
      current.url=URL.createObjectURL(blob);
      const audio=current.audio=new Audio(current.url);
      audio.onended=()=>{if(player.current===current)silence();};
      audio.onerror=fail;
      await audio.play();
    }catch{fail();}
  }
  async function record(){
    if(phase==="recording"){
      if(recorder.current?.state==="recording")recorder.current.stop();
      return;
    }
    silence();setError("");setPhase("waiting");setElapsed(0);
    const ticket=++micRequest.current;
    let stream;
    const release=()=>stream?.getTracks().forEach(track=>track.stop());
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(!alive.current || ticket!==micRequest.current){release();return;}
      const r=new MediaRecorder(stream,{audioBitsPerSecond:64000});
      recorder.current=r;
      const parts=[];
      const start=Date.now();
      r.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
      r.onerror=()=>{clearInterval(r.timer);recorder.current=null;release();setPhase("");setError(micError);};
      r.onstop=()=>{
        clearInterval(r.timer);release();
        if(recorder.current!==r)return;
        recorder.current=null;setPhase("");
        const blob=new Blob(parts,{type:r.mimeType.split(";")[0]});
        if(!blob.size || blob.size>5242880){setError(failed);return;}
        setDraft({blob,url:URL.createObjectURL(blob),seconds:Math.min(120,Math.max(1,Math.round((Date.now()-start)/1000)))});
      };
      r.start();
      setPhase("recording");
      r.timer=setInterval(()=>{
        const seconds=Math.floor((Date.now()-start)/1000);
        setElapsed(seconds);
        if(seconds>=120 && r.state==="recording")r.stop();
      },250);
    }catch{release();if(ticket===micRequest.current){setPhase("");setError(micError);}}
  }
  async function save(event){
    event.preventDefault();
    if(busy)return;
    const name=event.currentTarget.elements.noteTitle.value.trim();
    setError("");setPhase("saving");
    try{
      if(edit){
        const updated=await api("/"+edit._id,"PATCH",JSON.stringify({title:name}));
        setNotes(list=>list.map(n=>n._id===edit._id?updated:n));
      }else{
        const data=new FormData();
        data.append("title",name);
        data.append("seconds",draft.seconds);
        data.append("audio",draft.blob,"note");
        const saved=await api("","POST",data);
        setNotes(list=>[saved,...list.filter(n=>n._id!==saved._id)]);
      }
      setEdit(null);setDraft(null);
    }catch{setError(failed);}
    finally{setPhase("");}
  }
  async function remove(id){
    if(!window.confirm(l("Delete this voice note?","ఈ నోట్ తొలగించాలా?","यह नोट हटाएँ?")))return;
    silence();setPhase("saving");setError("");
    try{
      await api("/"+id,"DELETE");
      setNotes(list=>list.filter(n=>n._id!==id));
    }catch{setError(failed);}
    finally{setPhase("");}
  }
  return <section className="vn-card" aria-label={title}>
    <header className="patient-section-bar">
      <h2>{title}</h2>
      <Icon name="microphone" size={30}/>
    </header>
    <p className="patient-intro">{l("Record important tasks, thoughts or reminders.","ముఖ్యమైన పనులు, ఆలోచనలు లేదా జ్ఞాపకాలు రికార్డ్ చేయండి.","ज़रूरी काम, विचार या रिमाइंडर रिकॉर्ड करें।")}</p>
    {draft||edit?<form onSubmit={save}>
      {draft && <audio ref={preview} controls src={draft.url}/>}
      <label>{t("title")} {draft && "("+t("optional")+")"}
        <input name="noteTitle" maxLength={100} required={!!edit} defaultValue={edit?.title||""} placeholder={fallback}/>
      </label>
      <button disabled={busy} className="vn-primary">{busy?t("saving"):t("save")}</button>
      <button disabled={busy} type="button" onClick={()=>{setDraft(null);setEdit(null);setError("");}}>{t("cancel")}</button>
    </form>:<button className="vn-primary vn-record" disabled={busy||phase==="waiting"||pending} onClick={record}>
      {phase==="recording"?<>■ {l("Stop recording","ఆపండి","रोकें")} {duration(elapsed)} / 2:00</>:
       <><Icon name="microphone" size={29}/>{phase==="waiting"?l("Allow microphone access","మైక్ అనుమతి ఇవ్వండి","माइक की अनुमति दें"):l("Record a Voice Note","వాయిస్ నోట్ రికార్డ్ చేయండి","वॉइस नोट रिकॉर्ड करें")}</>}
    </button>}
    {phase==="waiting" && <button onClick={()=>{micRequest.current++;setPhase("");}}>{t("cancel")}</button>}
    {error && <div role="alert">{error} {!draft&&!edit&&<button onClick={load}>{t("retry")}</button>}</div>}
    <div className="vn-heading"><h3>{all?title:l("Recent Voice Notes","ఇటీవలి నోట్స్","हाल के वॉइस नोट्स")}</h3>
      {notes.length>2 && <button aria-expanded={all} onClick={()=>{silence();setAll(!all);}}>{all?t("showLess"):l("View All →","అన్నీ చూడండి →","सभी देखें →")}</button>}
    </div>
    {pending?<p>{t("loading")}</p>:!notes.length&&!error&&<p>{l("Your recordings will appear here.","మీ రికార్డింగ్‌లు ఇక్కడ కనిపిస్తాయి.","आपकी रिकॉर्डिंग यहाँ दिखेंगी।")}</p>}
    <div className="vn-list">{(all?notes:notes.slice(0,2)).map(n=><article key={n._id}>
      <button className="vn-play" disabled={!!phase||!!draft||!!edit} aria-label={(playing===n._id?l("Stop","ఆపు","रोकें"):l("Play","వినండి","सुनें"))+" "+(n.title||fallback)} onClick={()=>play(n._id)}>
        <Icon name={playing===n._id?"pause":"play"} size={21}/></button>
      <div><button className="vn-title" disabled={!!phase||!!draft||!!edit}
        aria-label={l("Rename","పేరు మార్చండి","नाम बदलें")+" "+(n.title||fallback)}
        onClick={()=>{silence();setEdit(n);}}><strong>{n.title||fallback}</strong></button>
        <p>{stamp(n.createdAt)} · {duration(n.seconds)}</p></div>
      <button className="vn-delete" disabled={!!phase||!!draft||!!edit}
        aria-label={t("delete")+" "+(n.title||fallback)} onClick={()=>remove(n._id)}>
        <Icon name="trash" size={22}/>{t("delete")}
      </button>
    </article>)}</div>
  </section>;
}

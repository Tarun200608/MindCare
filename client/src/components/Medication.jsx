import {useEffect, useRef, useState} from "react";
import {Capacitor, registerPlugin} from "@capacitor/core";
import {medicationIntent, medicationView, medicationWeeks} from "../medication";
import {useMindAudio} from "./mindActivityServices";
import {pick} from "../safety/words";
import {getUIText} from "../uiTranslations";
import {voicePlayer} from "../reminderVoice";
import {doneKeys} from "../offlinePatient";
import {patientScope} from "../offlineStore";
import "./Medication.css";

const speech = registerPlugin("ReminderSpeech");
const caution = language => pick(language,
  "Reminder records do not confirm medicine was taken.",
  "రిమైండర్ రికార్డులు మందు తీసుకున్నట్లు నిర్ధారించవు.",
  "रिमाइंडर के रिकॉर्ड दवा लेने की पुष्टि नहीं करते।");
const contact = language => pick(language,
  "Please check with your caregiver.", "దయచేసి మీ సంరక్షకుడిని అడగండి.", "कृपया अपने देखभालकर्ता से पूछें।");

export function MedicationTrend({data,language}) {
  const l=(...args)=>pick(language,...args);
  const {weeks,repeated}=medicationWeeks(data);
  return <section className="med-panel">
    <h3>{l("Caregiver medication reminders","సంరక్షకుడు పెట్టిన మందుల రిమైండర్లు","देखभालकर्ता के दवा रिमाइंडर")}</h3>
    <p>{caution(language)}</p>
    {weeks.map(({completed,missed},index)=>{
      const total=completed+missed;
      return <div className="med-week" key={index}>
        <strong>{index ? l("Previous 7 days","అంతకుముందు 7 రోజులు","पिछले सप्ताह के 7 दिन") :
          l("Last 7 days","గత 7 రోజులు","बीते 7 दिन")}</strong>
        {total ? <><span>{completed} {getUIText(language,"completed")} · {missed} {getUIText(language,"missed")}</span>
          <span><progress aria-label={getUIText(language,"completed")} value={completed} max={total}/> {Math.round(100*completed/total)}%</span></> :
          <span>{l("No records","రికార్డులు లేవు","कोई रिकॉर्ड नहीं")}</span>}
      </div>;
    })}
    {repeated.map(row=><p className="med-advice" key={row.id+row.title+row.time}>
      <strong>{row.title} · {row.time}</strong> — {l(
        row.count+" reminders marked missed in the last 7 days. Check in with the patient and review whether the reminder was audible and easy to confirm.",
        "గత 7 రోజుల్లో "+row.count+" రిమైండర్లు తప్పిపోయాయి. రిమైండర్ వినిపిస్తోందా, పూర్తి చేయడం సులభమేనా అని అడగండి.",
        "बीते 7 दिनों में "+row.count+" रिमाइंडर छूटे। पूछें कि रिमाइंडर सुनाई देता है और उसे पूरा दर्ज करना आसान है या नहीं।")}
    </p>)}
  </section>;
}

export function RecordedVoice({item,language}) {
  const player=useRef();
  const [state,setState]=useState("");
  useEffect(()=>{
    return ()=>{player.current?.stop();player.current=null;};
  },[item._id,item.updatedAt]);
  async function play() {
    if(player.current) {player.current.stop(); player.current=null; setState(""); return;}
    const current=voicePlayer(item);
    player.current=current;
    setState("playing");
    try {
      await current.play();
      if(player.current===current) setState("");
    } catch {
      if(player.current===current) setState("failed");
    } finally {
      current.stop();
      if(player.current===current) player.current=null;
    }
  }
  return <div className="med-voice">
    <button type="button" onClick={play}>{state==="playing" ? pick(language,"Stop","ఆపు","रोकें") :
      pick(language,"Play recording","రికార్డింగ్ వినండి","रिकॉर्डिंग सुनें")}</button>
    {state==="failed" && <p role="alert">{contact(language)}</p>}
  </div>;
}

function recognize(language,signal) {
  if(Capacitor.getPlatform()==="android") return speech.listen({language}).then(r=>r.text);
  return new Promise((resolve,reject)=>{
    const Recognition=window.SpeechRecognition || window.webkitSpeechRecognition;
    const input=new Recognition();
    const abort=()=>input.abort();
    signal.addEventListener("abort",abort,{once:true});
    input.lang=language;
    input.onresult=e=>resolve(e.results[0][0].transcript);
    input.onerror=reject;
    input.onend=()=>{signal.removeEventListener("abort",abort); resolve("");};
    input.start();
  });
}

export function MedicationAssistant({items,language,cached}) {
  const l=(...args)=>pick(language,...args);
  const audio=useMindAudio(language);
  const [done,setDone]=useState(new Set());
  const [answer,setAnswer]=useState(null);
  const [listening,setListening]=useState(false);
  const input=useRef(null);
  const latest=useRef();
  const labels={
    upcoming:l("Next reminder","తదుపరి రిమైండర్","अगला रिमाइंडर"),
    history:l("Reminder status","రిమైండర్ స్థితి","रिमाइंडर की स्थिति")
  };
  const offline=cached || !navigator.onLine;
  const snapshot=JSON.stringify([language,offline,[...done],
    items.filter(i=>i.caregiverConfigured).map(i=>[i._id,i.updatedAt,i.medicationRecords])]);
  function answerFor(intent) {
    if(!intent) return contact(language);
    const rows=medicationView(items,done)[intent];
    if(!rows?.length) return contact(language);
    const lines=rows.slice(0,3).map(({item,at,status})=>[
      item.title, at.toLocaleDateString(language,{month:"short",day:"numeric"}),item.scheduledTime,
      status && getUIText(language,status)
    ].filter(Boolean).join(", "));
    return [offline && l("Saved information","సేవ్ చేసిన సమాచారం","सहेजी गई जानकारी"),
      labels[intent],...lines,intent==="history" && caution(language),offline && contact(language)]
      .filter(Boolean).map(line=>line.replace(/[.।]$/u,"")).join(". ");
  }
  function reply(intent) {
    const text=answerFor(intent);
    setAnswer({text,snapshot});
    audio.speak(text);
  }
  useEffect(()=>{
    latest.current=reply;
    return ()=>{ latest.current=null; };
  });
  useEffect(()=>{
    const controller=new AbortController();
    input.current=controller;
    let active=true;
    const scope=patientScope();
    if(scope) doneKeys(scope).then(keys=>{
      if(active)setDone(previous=>new Set([...previous,...keys]));
    }).catch(()=>{});
    const onDone=e=>setDone(previous=>new Set(previous).add(e.detail.reminderKey));
    window.addEventListener("mindcare:completion",onDone);
    return ()=>{
      active=false;
      controller.abort();
      window.removeEventListener("mindcare:completion",onDone);
    };
  },[]);
  const {stop}=audio;
  useEffect(()=>()=>stop(),[snapshot,stop]);
  async function listen() {
    audio.stop();
    setListening(true);
    try {
      const text=await recognize(language,input.current.signal);
      latest.current?.(medicationIntent(text));
    }
    catch {latest.current?.();}
    finally {setListening(false);}
  }
  return <section className="med-panel">
    <h2>{l("Medication reminders","మందుల రిమైండర్లు","दवा रिमाइंडर")}</h2>
    <p>{l("Say or select","చెప్పండి లేదా ఎంచుకోండి","बोलें या चुनें")}</p>
    <div className="med-buttons">
      <button type="button" disabled={listening} onClick={listen}>{listening ?
        l("Listening…","వింటున్నాను…","सुन रहा हूँ…") : l("Ask by voice","మాట్లాడి అడగండి","बोलकर पूछें")}</button>
      {Object.entries(labels).map(([key,label])=><button key={key} type="button"
        disabled={listening} onClick={()=>reply(key)}>{label}</button>)}
    </div>
    <p role="status">{answer?.snapshot===snapshot && answer.text}</p>
    {audio.unavailable && <small>{contact(language)}</small>}
  </section>;
}

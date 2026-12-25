import {SmsProvider} from "./SmsSafety";
import {useEffect,useState,useRef} from "react";
import {WorkspaceIcon as Icon} from "../components/WorkspaceShell";
import {Capacitor} from "@capacitor/core";
import {atHome,homeRoute} from "./homeNavigation";
import PatientSafetyMonitor from "../components/PatientSafetyMonitor";
import {useMindAudio} from "../components/mindActivityServices";
import {getUIText} from "../uiTranslations";
import {useSafety} from "./useSafety";
import {words} from "./words";
import "./Journey.css";

const phoneNumber=value=>{
  const number=value?.replace(/[\s().-]/g,"");
  return /^\+?\d{7,15}$/.test(number)?number:null;
};
export default function PatientGuide({showShortcuts=true,id,language,onMessages,phone,children,homeAction}){
  const {state,reload,fault}=useSafety(id);
  const w=words(language),t=k=>getUIText(language,k);
  const audio=useMindAudio(language,id);
  const [status,setStatus]=useState("");
  const [incident,setIncident]=useState(null);
  const spoken=useRef(""),trip=useRef(false);
  const previous=useRef(null),lastEvent=useRef(null),latest=useRef(null);
  latest.current=state;

  useEffect(()=>{
    if(!state)return;
    const active=state.safeZone?.enabled && ["active","acknowledged"].includes(state.event?.status)?state.event._id:null;
    setIncident(active);
    if(active && active!==lastEvent.current){
      setStatus("");trip.current=true;previous.current=null;
    }else if(!active&&lastEvent.current&&state.zoneState==="returned"&&state.eventId===lastEvent.current){
      setStatus(old=>old==="atHome"?old:"backSafe");
    }
    lastEvent.current=active;
  },[state]);
  useEffect(()=>{
    if(!["backSafe","atHome"].includes(status))return;
    const timeout=setTimeout(()=>setStatus(""),15000);
    return ()=>clearTimeout(timeout);
  },[status]);
  const prompt=status|| (incident?"homeVoice":"quickVoice");
  const playPrompt=()=>audio.speak(w(prompt));
  useEffect(()=>{
    const key=status||incident;
    if(!key){spoken.current="";return;}

    if(spoken.current===key+language)return;
    spoken.current=key+language;
    playPrompt();
  },[status,incident,language]);
  function observe(fix,destination){
    if(!trip.current)return;
    if(!atHome(fix,destination)){previous.current=null;return;}
    const first=previous.current;
    if(!first||!atHome(first,destination)){previous.current=fix;return;}
    if(fix.timestamp-first.timestamp<3000)return;
    trip.current=false;
    setStatus("atHome");
  }
  function report(data,fix){
    if(data.returnedAlert?.resolutionReason==="returned"){
      setIncident(null);
      setStatus(old=>old==="atHome"?old:"backSafe");
    }
    observe(fix,latest.current?.home);
    reload();
  }
  function navigate(){
    audio.stop();
    if(!state){setStatus(fault||"finding");reload();return;}
    const route=homeRoute(state.home);
    if(route.error){setStatus(route.error);return;}
    try{
      if(Capacitor.isNativePlatform())window.location.assign(route.url);
      else {
        const tab=window.open(route.url,"_blank");
        if(!tab){setStatus("mapFail");return;}
        tab.opener=null;
      }
      trip.current=true;previous.current=null;
      setStatus("");
    }catch{setStatus("mapFail");}
  }
  useEffect(()=>{if(state&&status==="finding")setStatus("");},[state,status]);
  useEffect(()=>{homeAction.current=navigate;return ()=>{homeAction.current=null;};});
  const panel=useRef(null);
  useEffect(()=>{
    if(status||incident)panel.current?.scrollIntoView({block:"nearest"});
  },[status,incident]);
  const callBox=useRef(null);
  const [contacts,setContacts]=useState(null);
  useEffect(()=>{
    if(state) setContacts({id,primary:state.home?.primary||state.fallbackPhone,backup:state.home?.backup});
  },[state,id]);
  const cached=contacts?.id===id && !state?contacts:null;
  const home=state?.home;
  const routeError=homeRoute(home).error;
  useEffect(()=>{
    if(state && (status==="noHome" || status==="needCompanion") && status!==routeError)
      setStatus(routeError || "");
  },[state,status,routeError]);
  const primary=phoneNumber(home?.primary||cached?.primary)||phoneNumber(phone)||phoneNumber(state?.fallbackPhone);
  const backup=phoneNumber(home?.backup||cached?.backup);
  function call(){
    audio.stop();
    callBox.current?.showModal();
    audio.speak(w(primary||backup?"confirmCall":"noPhone"));
  }
  function emergency(){
    const number=phoneNumber(phone)||primary||backup;
    if(!number)return call();
    if(window.confirm(w("confirmCall")+" "+number))window.location.href="tel:"+number;
  }
  return <>
    <PatientSafetyMonitor patientId={id} language={language}
      enabled={Boolean(state?.safeZone?.enabled)}
      onFix={report} onError={reload}/>
    <div className="guide">
      {showShortcuts && <nav className="mobile-safety" aria-label={t("patientSafety")}>
        <button aria-label={w("takeHome")} onClick={navigate}><Icon name="home" size={30}/></button>
        <button aria-label={w("emergency")} onClick={emergency}><Icon name="phone" size={27}/></button>
      </nav>}
      {(incident||status)&&<section ref={panel} className={"quick-home"+(incident?" guide-warning":"")} aria-labelledby="take-home-heading">
        <svg viewBox="0 0 128 128" aria-hidden="true" className="home-picture">
          <circle cx="64" cy="64" r="63" fill="#c6eedc"/>
          <path fill="white" d="M22 58 64 22l42 36v51H22Z"/>
          <path d="M10 62 64 16l54 46" stroke="#00634e" strokeWidth="10" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
          <rect x="49" y="77" width="30" height="32" rx="5" fill="#008163"/>
          <path d="M64 72 49 59Q42 43 57 44L64 48Q80 36 82 54Q83 58 64 72" fill="#df6847"/>
        </svg>
        <div>
          <h2 id="take-home-heading">{w(incident?"warning":"takeHome")}</h2>
          <p>{w(incident?"outsideArea":"homeHelp")}</p>
          <p role="status">{status&&w(status)}</p>
          <div className="guide-buttons">
            {(!state || !routeError) && <button className="guide-primary" onClick={navigate}><Icon name="home" size={30}/>{w(incident?"takeHome":"navigate")}</button>}
            <button onClick={call}><Icon name="phone" size={27}/>{w("callMine")}</button>
            <button onClick={playPrompt}><Icon name="speaker" size={28}/>{w("hearHome")}</button>
            {status&&<button onClick={()=>{audio.stop();setStatus("");}}>{t("close")}</button>}
          </div>
        </div>
      </section>}
      {audio.unavailable && <p role="status">{w("voiceError")}</p>}
      <dialog className="guide-call" ref={callBox}>
        <h2>{w(primary||backup?"confirmCall":"noPhone")}</h2>
        {primary && <a href={"tel:"+primary}>{w("call")} · {primary}</a>}
        {backup && <a href={"tel:"+backup}>{w("backup")} · {backup}</a>}
        <button onClick={()=>{callBox.current.close();onMessages();}}>{t("messages")}</button>
        <button onClick={()=>{audio.stop();callBox.current.close();}}>{t("close")}</button>
      </dialog>
    </div>
    <SmsProvider id={id} state={state}>{children}</SmsProvider>
  </>;
}

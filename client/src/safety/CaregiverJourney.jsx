import {smsLabel} from "./SmsSafety";
import {useEffect,useState} from "react";
import {words,pick} from "./words";
import {useSafety,request} from "./useSafety";
import JourneyMap,{located} from "./JourneyMap";
import {getUIText} from "../uiTranslations";

const fmt=(time,language)=>time?new Date(time).toLocaleString(language):"—";
const coord=p=>located(p)?p.latitude.toFixed(5)+", "+p.longitude.toFixed(5):"—";
function homeImage(file){
  return createImageBitmap(file).then(image=>{
    const canvas=document.createElement("canvas");
    const scale=Math.min(1,420/Math.max(image.width,image.height));
    canvas.width=image.width*scale;canvas.height=image.height*scale;
    canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);
    image.close();
    return canvas.toDataURL("image/jpeg",.65);
  });
}

export function HomeSettings({id,language}) {
  const {state,reload,fault}=useSafety(id);
  const w=words(language);
  if(!state)return fault?<div role="status">{w("failure")} <button onClick={reload}>{w("retry")}</button></div>:null;
  return <section className="journey-tools">
    <Settings id={id} initial={state.home} zone={state.safeZone} language={language} reload={reload}/>
  </section>;
}

function Settings({id,initial,language,zone,reload}){
  const [draft,setDraft]=useState(null);
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const w=words(language),t=k=>getUIText(language,k);
  const l=(...args)=>pick(language,...args);
  const value=draft||initial||{};
  const change=fields=>{setMessage("");setDraft({...value,...fields});};
  const pin={...value,latitude:parseFloat(value.latitude),longitude:parseFloat(value.longitude)};
  const fields=[
    ["name",l("Home name","ఇంటి పేరు","घर का नाम")],
    ["address",l("Home address","ఇంటి చిరునామా","घर का पता")],
    ["latitude",t("latitude"),-90,90],["longitude",t("longitude"),-180,180],
    ["primary",l("Primary caregiver phone","సంరక్షకుడి ఫోన్","देखभालकर्ता का फोन")],
    ["backup",w("backup")],
    ["wrongTurns",l("Route deviations","దారి మార్పులు","रास्ते से भटकाव"),1,10],
    ["inactivitySeconds",l("Inactivity (seconds)","కదలిక లేని సెకన్లు","निष्क्रियता (सेकंड)"),60,1800],
    ["staleSeconds",l("GPS timeout (seconds)","జీపీఎస్ గడువు (సెకన్లు)","जीपीएस समय सीमा (सेकंड)"),30,300],
  ];
  async function save(e){
    e.preventDefault();setBusy(true);setMessage("");
    try{
      const body=Object.fromEntries(fields.map(([key,,min])=>[key,min==null?(value[key]||"").trim():Number(value[key])]));
      body.independent=!!value.independent;
      body.photo=value.photo||null;
      await request("home-safety/"+id+"/home",body,"PUT");
      await reload();setDraft(null);setMessage(t("savedSuccessfully"));
    }catch{setMessage(w("failure"));}finally{setBusy(false);}
  }
  const [expanded,setExpanded]=useState(false);
  return <details className="journey-settings" onToggle={e=>setExpanded(e.currentTarget.open)}>
    <summary>{w("settings")}</summary>
    {expanded && <form onSubmit={save}>
      <p>{l("Tap the map to set the home entrance. The safe-zone circle stays separate.","ఇంటి ప్రవేశాన్ని మ్యాప్‌లో ఎంచుకోండి. సురక్షిత ప్రాంతం వేరు.","नक्शे पर घर का प्रवेश चुनें। सुरक्षित क्षेत्र अलग है।")}</p>
      <JourneyMap home={located(pin)?pin:null} zone={zone} language={language} onPin={change}/>
      <div className="journey-fields">{fields.map(([key,label,min,max])=>
        <label key={key}>{label}<input type={min==null?["primary","backup"].includes(key)?"tel":"text":"number"}
          maxLength={250} min={min} max={max} step={min<0?"any":1} required={min!=null}
          pattern={["primary","backup"].includes(key)?"[+]?[0-9]{7,15}":undefined}
          value={value[key]??""} onChange={e=>change({[key]:e.target.value})}/></label>)}
      </div>
      <label>{l("Optional home photo","ఇంటి ఫోటో","घर का फ़ोटो")}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e=>{
        const file=e.target.files[0];if(!file)return;
        setBusy(true);
        try{const photo=await homeImage(file);if(photo.length>90000)throw Error();change({photo});}
        catch{setMessage(w("failure"));}finally{setBusy(false);}
      }}/></label>
      {value.photo&&<div><img width="130" src={value.photo} alt={value.name||w("home")}/><button type="button" onClick={()=>change({photo:null})}>{t("remove")}</button></div>}
      <label><input type="checkbox" checked={!!value.independent} onChange={e=>change({independent:e.target.checked})}/>
        {l("Allow independent walking directions","స్వతంత్ర నడక సూచనలు అనుమతించండి","अकेले पैदल मार्गदर्शन की अनुमति दें")}</label>
      <button disabled={busy}>{t("saveChanges")}</button>
      <p role="status">{message}</p>
    </form>}
  </details>;
}

export default function CaregiverJourney({patient,language,compact=false,onSafety,onZoneLoaded}){
  const {state,reload,gps,fresh,action,fault}=useSafety(patient._id);
  useEffect(()=>{
    if(state?.safeZone) onZoneLoaded?.(state.safeZone);
  },[state?.safeZone,onZoneLoaded]);
  const event=state?.event, j=state?.journey;
  const l=(...args)=>pick(language,...args);
  const t=k=>getUIText(language,k), w=words(language);
  const [map,setMap]=useState(false);
  useEffect(()=>{
    if(event?._id && !event.caregiverShownAt)action("seen",event._id).catch(()=>{});
  },[event?._id,action]);
  if(!state)return fault?<div role="status">{w("failure")} <button onClick={reload}>{w("retry")}</button></div>:null;
  if(compact&&!event)return null;
  const fix=state.location||event?.lastKnownLocation;
  const route=fresh&&j?.status==="returning"?j.route:null;
  const maps=located(fix)?"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(coord(fix)):null;
  const content=<>
    {compact && <h2>{patient.name} · {event?w("outsideShort"):w("journey")}</h2>}
    <div className="journey-facts">
      {event&&<><span>{t("wanderingAlert")} · {fmt(event.createdAt,language)}</span>
        <strong>{t("distanceMetersOutside").replace("{distance}",Math.round(event.distanceFromSafeZoneMeters))}</strong></>}
      <span>{t("lastKnown")} · {coord(fix)} {fix?.accuracyMeters!=null && " ±"+Math.round(fix.accuracyMeters)+" m"}</span>
      <span>{w(gps)} · {fmt(fix?.capturedAt,language)}</span>
      {fresh && j?.status && !(event && j.status==="arrived" && String(j.eventId)!==String(event._id)) && <strong>{w(j.status)}</strong>}
      {!compact && state.zoneState && <span>{w(state.zoneState==="outside"?"outsideShort":state.zoneState)}</span>}
      {state.assistanceAt&&<span>{l("Assistance requested","సహాయం కోరారు","मदद माँगी गई")} · {fmt(state.assistanceAt,language)}</span>}
      {j?.startedAt&&<span>{w("started")} · {fmt(j.startedAt,language)}</span>}
      {route&&<span>{route.remaining} {w("remaining")} · {w("eta")} {fmt(route.eta,language)}</span>}
      {j?.failure&&<span>{w(j.failure)}</span>}
      {state.home?.address&&<span>⌂ {state.home.address}</span>}
    </div>
    <div className="guide-buttons">
      {maps&&<a href={maps} target="_blank" rel="noreferrer">{l("View on map","మ్యాప్‌లో చూడండి","नक्शे पर देखें")}</a>}
      {compact&&<><button onClick={()=>setMap(!map)}>{map?t("showLess"):l("View journey","ప్రయాణం చూడండి","यात्रा देखें")}</button>
      <button onClick={onSafety}>{t("patientSafety")}</button></>}
    </div>
    {(!compact||map)&&<JourneyMap location={fix} home={state.home} zone={state.safeZone} fresh={fresh} route={route} language={language}/>}
    </>;
  if(compact)return <section className="journey-card urgent">{content}</section>;
  return <section className="journey-tools">
    {state.lastOfflineExit && <div className="journey-facts">
      <strong>Last offline safe-zone exit</strong>
      <span>{fmt(state.lastOfflineExit.capturedAt,language)} · {coord(state.lastOfflineExit)}</span>
      <span>SMS · {smsLabel(state.lastOfflineExit.status)}</span>
    </div>}
    <details className="journey-settings" onToggle={e=>setMap(e.currentTarget.open)}>
      <summary>{w("journey")} · {w(gps)}</summary>
      {map && content}
    </details>
    <Settings id={patient._id} initial={state.home} zone={state.safeZone} language={language} reload={reload}/>
  </section>;
}

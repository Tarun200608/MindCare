import { useState, useRef, useEffect, useCallback } from "react";
import { API_URL } from "../api";
import { socket } from "../socket";
import { getUIText } from "../uiTranslations";
import { activities, localized } from "./mindActivityContent";
import { WorkspaceIcon } from "./WorkspaceShell";
import { TaskFields } from "./CaregiverDailyPlan";
import "./CareInsights.css";

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const events = ["plan:changed","activity:updated","mood:updated","reminder:updated"];
const headers = () => ({ Authorization: "Bearer " + localStorage.getItem("mindset_ner_token") });

export default function CareInsights({ patient, language }) {
  const id = patient._id;
  const t = (key, params) => getUIText(language, "insight_"+key, params);
  const ui = key => getUIText(language,key);
  const [data,setData] = useState(null);
  const [failed,setFailed] = useState(false);
  const [expanded,setExpanded] = useState(false);
  const [draft,setDraft] = useState(null);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  const editor = useRef(null);
  const revision = useRef(0);
  const reload = useCallback(async () => {
    const ticket = ++revision.current;
    try {
      const response = await fetch(API_URL+"/api/caregiver-action-plan/"+id+"/insights?timeZone="+encodeURIComponent(timeZone),
        { headers:headers(), cache:"no-store", signal:AbortSignal.timeout(15000) });
      if (!response.ok) throw Error();
      const result = await response.json();
      if (ticket === revision.current) {
        setData(result);
        setFailed(false);
      }
    } catch {
      if (ticket === revision.current) {
        setFailed(true);
        setData(null);
      }
    }
  },[id]);

  useEffect(() => {
    const refresh = () => { if (!document.hidden) reload(); };
    const update = event => { if (String(event.patientId) === String(id)) reload(); };
    const initial = setTimeout(reload,0);
    events.forEach(name => socket.on(name,update));
    socket.on("connect",refresh);
    document.addEventListener("visibilitychange",refresh);
    const timer = setInterval(refresh,60000);
    return () => {
      clearTimeout(initial);
      events.forEach(name => socket.off(name,update));
      socket.off("connect",refresh);
      document.removeEventListener("visibilitychange",refresh);
      clearInterval(timer);
    };
  },[id,reload]);

  async function decide(card, values) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(API_URL+"/api/daily-care-plan/"+id+"/items", {
        method:"POST", headers:{...headers(),"Content-Type":"application/json"},
        body:JSON.stringify({ insightId:card.id, version:card.version, date:card.date, timeZone, ...values }),
        signal:AbortSignal.timeout(15000),
      });
      if (!response.ok && response.status !== 409) throw Error();
      if (response.status === 409) setNotice("stale");
      editor.current?.close();
    } catch {
      setNotice("saveError");
    } finally {
      await reload();
      setBusy(false);
    }
  }

  function renderCard(card) {
    const { reason,practice,activity,priority,status,latest } = card;
    const name = type => localized(activities[type],language) || type;
    const mood = code => ui("mood"+code[0].toUpperCase()+code.slice(1));
    const stamp = value => new Date(value).toLocaleDateString(language,{day:"numeric",month:"short",year:"numeric"});
    const heading = activity ? name(activity) : card.mood ? ui("moodCheckIn") :
      card.id==="reminders" ? ui("reminders") : reason==="unused" ? name(practice) : t("participation");
    const title = practice ? name(practice) : heading;
    const instructions = card.mood ? t("talk") : card.id==="reminders" ? t(reason==="better"?"keep":"review") :
      !practice ? t("help") : practice==="familyFamiliarity" ? t("family") : t("practice",{name:title}) +
      (["difficulty","Declining"].includes(reason) ? " "+t("help") : "");
    const comparison = card.group || card.id==="participation";
    const why = t(reason,{n:card.count, missed:card.missed, a:card.previous, b:card.recent, half:card.half});
    return <article key={card.date+card.id} className="ci-card">
      <div className="ci-line"><h3>{heading}</h3><span className={"ci-"+priority}>{t(priority)}</span></div>
      {comparison && <>
        <div className="ci-metrics">{["previous","recent"].map(k=><div key={k}>{t(k)}
          <strong>{card[k]}{card.group && "%"}</strong></div>)}</div>
        {card.group ? <><b>{t("points",{n:(card.change>0?"+":"")+card.change})}</b>
          <p>{t("compare",{n:card.count,level:card.level,split:stamp(card.split)})}</p></> : <p>{t("weeks")}</p>}
      </>}
      {card.mood && <strong>{card.priorMood && mood(card.priorMood)+" → "}{mood(card.mood)}</strong>}
      {card.rate != null && <strong>{card.rate}% {ui("completed")} · {card.missed} {ui("missed")}</strong>}
      <small>{card.start && stamp(card.start)+" – "}{stamp(latest)}</small>
      <p><b>{t("why")}</b> {why}</p>
      <p><b>{t("action")}</b> {instructions}</p>
      <div className="ci-decision">
        <b>{t(status)}</b>
        {card.title && <p>{card.date} · {card.title} {card.time}<br/>{card.instructions}</p>}
        {card.completedAt && <small>{new Date(card.completedAt).toLocaleString(language)}</small>}
        {card.follow && <p>{t("follow")} · {stamp(card.follow.at)} · {card.follow.accuracy}%</p>}
        {status==="suggested" && <div className="ci-line">
          <button disabled={busy} onClick={()=>{
            setNotice("");
            setDraft({...card,type:"custom",title,instructions});
            editor.current.showModal();
          }}>{t("add")}</button>
          <button className="ci-secondary" disabled={busy} onClick={()=>decide(card,{dismiss:true})}>{t("dismiss")}</button>
        </div>}
      </div>
    </article>;
  }

  const today = data?.insights.filter(card=>card.date===data.date) || [];
  const older = data?.insights.filter(card=>card.date!==data.date) || [];
  const error = notice && <p role="alert">{t(notice)}</p>;
  return <section className="ci" aria-labelledby="care-insights">
    <div className="ci-line"><h2 id="care-insights"><WorkspaceIcon name="calendar" size={25}/> {t("heading")}</h2>
      {today.length>3 && <button className="ci-secondary" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
        {expanded ? ui("showLess") : t("more",{count:today.length})}</button>}
    </div>
    {!draft && error}
    {failed ? <p role="alert">{t("fail")} <button onClick={reload}>{t("retry")}</button></p> :
      !data ? <p role="status">{ui("loading")}</p> : !today.length ? <p>{t("empty")}</p> :
      <div className="ci-grid">{(expanded?today:today.slice(0,3)).map(renderCard)}</div>}
    {!!older.length && <details><summary>{t("history")} ({older.length})</summary>
      <div className="ci-grid">{older.map(renderCard)}</div></details>}
    <dialog className="task-editor" ref={editor} aria-labelledby="ci-confirm" onCancel={e=>{if(busy)e.preventDefault();}} onClose={()=>setDraft(null)}>
      {draft && <form onSubmit={event=>{
        event.preventDefault();
        decide(draft,Object.fromEntries(new FormData(event.currentTarget)));
      }}>
        <h2 id="ci-confirm">{t("add")}</h2>
        <p>{patient.name} · {draft.date}</p>
        <TaskFields draft={draft} language={language}/>
        {error}
        <div className="ci-line">
          <button type="button" className="ci-secondary" disabled={busy} onClick={()=>editor.current.close()}>{ui("cancel")}</button>
          <button disabled={busy} type="submit">{busy?ui("saving"):ui("save")}</button>
        </div>
      </form>}
    </dialog>
  </section>;
}

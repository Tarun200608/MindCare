import { socket } from "../socket";
import CaregiverDailyPlan from "./CaregiverDailyPlan";
import { activities, localized } from "./mindActivityContent";
import { useEffect, useState, useRef } from "react";
import { API_URL } from "../api";
import { getUIText } from "../uiTranslations";
import { WorkspaceIcon } from "./WorkspaceShell";

const patientFromStorage = () => {
  try { return JSON.parse(localStorage.getItem("mindset_ner_user") || "null")?.patientId; }
  catch { return null; }
};
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const today = () => new Intl.DateTimeFormat("en-CA").format(new Date());

function DailyCarePlan({ patientId = patientFromStorage(), readOnly = false, adherence, language = "en-IN" }) {
  const t = (key) => getUIText(language, key);
  const displayActivity = value => value === "mood" ? t("moodCheckIn") : localized(activities[value], language) || value;
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");
  const version = useRef(0);
  const loadPlan = async () => {
    if (!patientId) return;
    const id=++version.current;
    try {
      const token = localStorage.getItem("mindset_ner_token");
      const response = await fetch(`${API_URL}/api/daily-care-plan/${patientId}?date=${today()}&timeZone=${encodeURIComponent(timeZone)}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || t("unableToLoadDailyCarePlan"));
      if(id===version.current){setError("");setPlan(data.plan);}
    } catch (loadError) { if(id===version.current)setError(loadError.message); }
  };
  useEffect(() => {
    const refresh = event => { if(String(event.patientId)===String(patientId)) loadPlan(); };
    loadPlan();
    let day = today();
    const timer = window.setInterval(() => {
      if (today() !== day) {
        day = today();
        loadPlan();
      }
    }, 30000);
    window.addEventListener("mindcare:mood-saved",loadPlan);
    socket.on("activity:updated",refresh);
    socket.on("reminder:updated",refresh);
    socket.on("plan:changed",refresh);
    socket.on("mood:updated",refresh);
    socket.on("connect",loadPlan);
    window.addEventListener("focus",loadPlan);
    return ()=>{
      version.current++;
      window.clearInterval(timer);
      window.removeEventListener("mindcare:mood-saved",loadPlan);
      socket.off("activity:updated",refresh);
      socket.off("reminder:updated",refresh);
      socket.off("plan:changed",refresh);
      socket.off("mood:updated",refresh);
      socket.off("connect",loadPlan);
      window.removeEventListener("focus",loadPlan);
    };
  }, [patientId]);
  const complete = async (item) => {
    try {
      setUpdating(item.key);
      const token = localStorage.getItem("mindset_ner_token");
      const response = await fetch(`${API_URL}/api/daily-care-plan/${patientId}/items/${encodeURIComponent(item.key)}/complete`, { method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ date: plan.date, timeZone }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || t("unableToCompleteDailyCarePlanItem"));
      await loadPlan();
    } catch (completeError) { setError(completeError.message); }
    finally { setUpdating(""); }
  };
  if (!patientId || error) return readOnly && error ? <p role="alert">{error}</p> : null;
  if (!plan) return <section className="daily-care-plan"><p>{t("loadingDailyCarePlan")}</p></section>;
  if (readOnly) return <CaregiverDailyPlan {...{patientId, language, plan, adherence, displayActivity, t, loadPlan}}/>;
  return <section className={`daily-care-plan ${readOnly ? "readonly" : ""}`}>
    <header className="workspace-plan-header">
      <span className="workspace-activity-icon"><WorkspaceIcon name="calendar" size={28} /></span>
      <div><h2>{t("todaysCarePlan")}</h2><p className="daily-care-focus">{t("todaysFocus")} <strong>{displayActivity(plan.focus)}</strong></p></div>
      <div className="workspace-plan-progress">
        <strong>{plan.progress.completed} / {plan.progress.total} {t("completed")}</strong>
        <progress aria-label={t("progress")} value={plan.progress.completed} max={plan.progress.total || 1} />
      </div>
    </header>
    <div className="daily-care-items">{plan.items.map((item) => <article key={item.key} className={item.completed ? "completed" : ""}>
      <span aria-hidden="true">{item.completed ? "✓" : "○"}</span>
      <div><strong>{item.type === "mood" ? t("moodCheckIn") : item.type === "activity" ? displayActivity(item.title) : item.title}</strong><small>{item.type!=="reminder" && item.scheduledTime && item.scheduledTime+" · "}{item.type==="custom" ? "" : item.type === "mood" ? (item.completed ? t("todaysMoodCheckComplete") : t("completeTodaysMoodCheck")) : item.type === "activity" ? t("dailyMindChoice") : `${item.scheduledTime} — ${t("reminder")}`}</small>{item.instructions && <small style={{overflowWrap:"anywhere"}}>{item.instructions}</small>}</div>
      {!readOnly && item.canComplete && !item.completed && <button type="button" disabled={updating === item.key} onClick={() => complete(item)}>{t("markComplete")}</button>}
    </article>)}</div>
  </section>;
}

export default DailyCarePlan;

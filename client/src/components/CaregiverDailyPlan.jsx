import Recall from "../recall/Recall";
import { request } from "../safety/useSafety";
import { pick } from "../safety/words";
import { useRef, useState } from "react";
import { WorkspaceIcon as Icon } from "./WorkspaceShell";
import { mindTypes } from "../utils/mindSessions";
import FamilyFamiliarityTraining from "./FamilyFamiliarityTraining";
import MindMediaActivity from "./MindMediaActivities";

export default function CaregiverDailyPlan({ patientId, language, plan, adherence, displayActivity, t, loadPlan }) {
  const editor = useRef(null);
  const [draft,setDraft] = useState(null);
  const [busy,setBusy] = useState(false);
  const [failed,setFailed] = useState(false);
  const l = (...labels)=>pick(language,...labels);
  const add = l("Add task","పని జోడించండి","कार्य जोड़ें");
  const titleOf = item=>item.type==="activity"?displayActivity(item.title):item.type==="mood"?t("moodCheckIn"):item.title;
  function openEditor(item){
    setDraft({...item,date:plan.date});
    setFailed(false);
    editor.current.showModal();
  }
  async function save(event){
    event.preventDefault();
    if(busy)return;
    setBusy(true);
    setFailed(false);
    try{
      const values=Object.fromEntries(new FormData(event.currentTarget));
      await request("daily-care-plan/"+patientId+"/items"+(draft.key?"/"+encodeURIComponent(draft.key):""),
        {...values,date:draft.date,timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone},draft.key?"PUT":"POST");
      editor.current.close();
      await loadPlan();
    }catch{setFailed(true);}
    finally{setBusy(false);}
  }
  const dialog = useRef(null);
  const [activity, setActivity] = useState(null);
  const { completed, total } = plan.progress;
  const count = completed + " / " + total;
  const guidedProps = { patientId, language, guided:true, onBack:() => dialog.current.close() };
  return <>
    <div className="plan-metrics">
      <article className="plan-panel">
        <span className="plan-icon"><Icon name="target" size={33}/></span>
        <div><strong>{count}</strong>{t("tasksToday")}<progress value={completed} max={total || 1} aria-label={t("tasksToday")}/></div>
      </article>
      <article className="plan-panel">
        <span className="plan-icon"><Icon name="calendar" size={34}/></span>
        <div><strong>{adherence?.total ? adherence.adherenceRate + "%" : "—"}</strong>{t("reminderAdherence")}</div>
      </article>
      <article className="plan-panel">
        <span className="plan-icon"><Icon name={plan.focus === "mood" ? "smile" : "brain"} size={34}/></span>
        <div><strong>{displayActivity(plan.focus)}</strong>{t("todaysFocus")}</div>
      </article>
    </div>
    <section className="plan-panel plan-today">
      <header>
        <span className="plan-icon sunshine"><Icon name="sun" size={33}/></span>
        <div><h2>{t("todaysCarePlan")}</h2><p>{t("planDescription")}</p></div>
        <strong className="plan-tag">{count} {t("completed")}</strong>
        <button className="task-add" onClick={()=>openEditor({type:"custom"})}><Icon name="plus"/>{add}</button>
      </header>
      <dialog className="task-editor" ref={editor} aria-labelledby="task-title" onCancel={e=>{if(busy)e.preventDefault();}} onClose={e=>{if(!e.currentTarget.open)setDraft(null);}}>
        {draft && <form key={draft.key || "new"} onSubmit={save}>
          <h2 id="task-title">{draft.key?t("edit")+" · "+titleOf(draft):add}</h2>
          <small>{t("todaysCarePlan")} · {draft.date}</small>
          {draft.type==="custom" && <label>{l("Task name","పని పేరు","कार्य का नाम")}
            <input name="title" required pattern=".*\S.*" maxLength={100} defaultValue={draft.title}/></label>}
          {draft.type!=="reminder" ? <label>{l("Time (optional)","సమయం (ఐచ్ఛికం)","समय (वैकल्पिक)")}
            <input name="time" type="time" defaultValue={draft.scheduledTime}/></label> :
            <p>{draft.scheduledTime} · {l("Change the schedule in Reminders.","సమయాన్ని రిమైండర్లలో మార్చండి.","समय रिमाइंडर में बदलें।")}</p>}
          <label>{l("Instructions for the patient","రోగికి సూచనలు","रोगी के लिए निर्देश")}
            <textarea name="instructions" rows={3} maxLength={500} defaultValue={draft.instructions}/></label>
          {failed && <p role="alert">{l("Unable to save. Please try again.","సేవ్ కాలేదు. మళ్ళీ ప్రయత్నించండి.","सेव नहीं हुआ। फिर कोशिश करें।")}</p>}
          <div className="plan-buttons">
            <button type="button" disabled={busy} onClick={()=>editor.current.close()}>{t("cancel")}</button>
            <button type="submit" disabled={busy}>{busy?t("saving"):t("save")}</button>
          </div>
        </form>}
      </dialog>
      {plan.items.map(item => {
        const mood = item.type === "mood";
        const mind = item.type === "activity";
        return <article key={item.key} className="plan-task">
          {item.completed ? <Icon name="check" size={25}/> : <span className="plan-circle"/>}
          <span className={"plan-icon " + item.type}><Icon name={mind ? "brain" : mood ? "smile" : item.type==="custom" ? "list" : item.reminderType === "medicine" ? "capsule" : "bell"} size={29}/></span>
          <div><h3>{mood ? t("moodCheckIn") : mind ? displayActivity(item.title) : item.title}</h3>
            <p>{item.type!=="reminder" && item.scheduledTime && item.scheduledTime+" · "}{item.type==="custom"?"":mood ? t(item.completed ? "todaysMoodCheckComplete" : "completeTodaysMoodCheck") : mind ? t("dailyMindChoice") : item.scheduledTime + " — " + t("reminder")}</p>
            {item.instructions && <p>{item.instructions}</p>}
          </div>
          <button className="task-edit" aria-label={t("edit")+" "+titleOf(item)} onClick={()=>openEditor(item)}><Icon name="pencil" size={17}/>{t("edit")}</button>
          {item.completed ? <strong className="plan-tag"><Icon name="check" size={18}/>{t("completed")}</strong>
            : mind && mindTypes.includes(item.title) && <button onClick={() => {setActivity(item.title); dialog.current.showModal();}}>
              <Icon name="play" size={17}/>{t("startActivity")}
            </button>}
        </article>;
      })}
      <dialog ref={dialog} aria-label={displayActivity(plan.focus)} onClose={() => setActivity(null)}>
        {activity && (activity === "familyFamiliarity" ? <FamilyFamiliarityTraining {...guidedProps}/> : ["kitchen","objects","basket"].includes(activity)? <Recall {...guidedProps} activity={activity}/> : <MindMediaActivity {...guidedProps} activity={activity}/>)}
      </dialog>
    </section>
  </>;
}

import DailyCarePlan from "./DailyCarePlan";
import {pick} from "../safety/words";
import ReminderVoice from "./ReminderVoice";
import { WorkspaceIcon as Icon } from "./WorkspaceShell";
import "./ReminderManager.css";

const types = { medicine: "medicine", hydration: "hydration", daily_activity: "dailyActivity", appointment: "appointment" };
function displayTime(time, language) {
  const [hour, minute] = time.split(":").map(Number);
  return new Date(2000, 0, 1, hour, minute).toLocaleTimeString(language, {hour:"2-digit", minute:"2-digit", hour12:true}).toUpperCase();
}
import { useEffect, useRef, useState } from "react";
import calendarArt from "../assets/reminder-calendar.svg";
import { API_URL } from "../api";
import { socket } from "../socket";
import { getUIText } from "../uiTranslations";

const initialForm = {
  type: "medicine", title: "", description: "", scheduledDate: "", scheduledTime: "", recurrence: "once",
};

function ReminderManager({ onBack, language = "en-IN" }) {
  const t = (key) => getUIText(language, key);
  const [patients, setPatients] = useState([]);
  const [selected, setSelected] = useState("");
  const [failure, setFailure] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const token = localStorage.getItem("mindset_ner_token");
    async function loadPatients() {
      const response = await fetch(`${API_URL}/api/connections/my-patients`, {
        headers: { Authorization: `Bearer ${token}` }, signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || t("failedToLoadConnectedPatients"));
      const connected = data.patients?.map(entry => entry.patient).filter(patient => patient?._id);
      if (!connected?.length) throw new Error(t("noAcceptedPatientsConnected"));
      setPatients(connected);
    }
    loadPatients().catch(err => { if (!controller.signal.aborted) setFailure(err.message); });
    return () => controller.abort();
  }, []);
  const patient = patients.find(item => item._id === selected) || patients[0];
  if (!patient) return <div className="rm-manager-page">
    <div className="rm-manager-loading" role="status">{failure || t("loadingReminders")}</div>
    {failure && <button type="button" onClick={onBack}>{t("backToDashboard")}</button>}
  </div>;
  return <PatientSchedule key={patient._id} {...{patient, patients, setSelected, onBack, language}} />;
}

function PatientSchedule({patient, patients, setSelected, onBack, language}) {
  const t = (key) => getUIText(language, key);
  const { _id: patientId, name: patientName } = patient;
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [editingReminder, setEditingReminder] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [filter, setFilter] = useState("");
  const [voice,setVoice]=useState(undefined);
  const [recording,setRecording]=useState(false);
  const [saving,setSaving]=useState(false);
  const formRef = useRef(null);
  const visible = reminders.filter(item => !filter || item.type === filter);
  const token = localStorage.getItem("mindset_ner_token");

  const loadReminders = async () => {
    try {
      setLoading(true); setError("");
      if (!token) throw new Error(t("authenticationRequired"));
      const response = await fetch(`${API_URL}/api/reminders/${patientId}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || t("failedToLoadReminders"));
      setReminders(data.reminders || []);
    } catch (err) {
      console.error(err); setError(err.message);
    } finally { setLoading(false); }
  };

  useEffect(() => { loadReminders(); }, []);
  useEffect(() => {
    const handleReminderUpdate = (event) => {
      if (patientId && String(event.patientId) === String(patientId)) loadReminders();
    };
    socket.on("reminder:updated", handleReminderUpdate);
    return () => socket.off("reminder:updated", handleReminderUpdate);
  }, [patientId]);
  const handleChange = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const setTimePart = (part, value) => {
    const [currentHour = "", currentMinute = ""] = form.scheduledTime.split(":");
    setForm({
      ...form,
      scheduledTime: part === "hour"
        ? `${value}:${currentMinute}`
        : `${currentHour}:${value}`,
    });
  };
  const notifyUpdate = () => localStorage.setItem("mindset_ner_reminders_updated", Date.now().toString());

  const submitReminder = async (event) => {
    event.preventDefault(); setMessage(""); setError("");
    if(recording || saving)return;
    if (!form.title || !/^\d{2}:\d{2}$/.test(form.scheduledTime)) { setError(t("titleAndCompleteTimeRequired")); return; }
    try {
      setSaving(true);
      const isEditing = Boolean(editingReminder);
      const details=JSON.stringify({patientId,...form,scheduledDate:form.scheduledDate||null,removeVoice:voice===null});
      const headers={Authorization:"Bearer "+token};
      let body=details;
      if(voice){
        body=new FormData();
        body.append("details",details);
        body.append("voice",voice,voice.name||"voice.webm");
      }else headers["Content-Type"]="application/json";
      const response = await fetch(isEditing ? `${API_URL}/api/reminders/${editingReminder._id}` : `${API_URL}/api/reminders`, {
        method: isEditing ? "PUT" : "POST",
        headers,body,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || (isEditing ? t("failedToUpdateReminder") : t("failedToCreateReminder")));
      setVoice(undefined);
      setMessage(isEditing ? t("reminderUpdatedSuccessfully") : t("reminderCreatedSuccessfully")); notifyUpdate(); setFilter(""); setEditingReminder(null); setForm(initialForm); await loadReminders();
    } catch (err) { setError(err.message); } finally {setSaving(false);}
  };

  const deleteReminder = async (id) => {
    try {
      const response = await fetch(`${API_URL}/api/reminders/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || t("failedToDeleteReminder"));
      if (editingReminder?._id === id) cancelEditing();
      setReminders((current) => current.filter((reminder) => reminder._id !== id)); notifyUpdate(); setMessage(t("reminderDeletedSuccessfully"));
    } catch (err) { setError(err.message); }
  };

  const startEditing = (reminder) => {
    formRef.current?.scrollIntoView({ block:"nearest" });
    formRef.current?.elements.namedItem("title")?.focus({preventScroll:true});
    setVoice(undefined);setRecording(false);
    setEditingReminder(reminder);
    setForm({ type: reminder.type, title: reminder.title, description: reminder.description || "", scheduledDate: reminder.scheduledDate ? new Date(reminder.scheduledDate).toISOString().split("T")[0] : "", scheduledTime: reminder.scheduledTime || "", recurrence: reminder.recurrence || "once" });
    setMessage(""); setError("");
  };
  const cancelEditing = () => { setVoice(undefined);setRecording(false); setEditingReminder(null); setForm(initialForm); };
  const getIcon = (type) => ({ medicine: "💊", hydration: "💧", daily_activity: "🌿", appointment: "🏥" }[type] || "🔔");
  const recurrenceLabel = (recurrence) => {
    if (recurrence === "daily") return t("everyDay");
    if (recurrence === "weekly") return t("everyWeek");
    return t("once");
  };
  const activeReminderLabel = reminders.length === 1 ? t("activeReminder") : t("activeReminders");


  return (
    <div className="schedule-page">
      <main className="rm-manager-shell">
        <header className="rm-manager-header">
          <button className="rm-back-button" onClick={onBack}><span aria-hidden="true">←</span> {t("backToDashboard")}</button>
          <div className="rm-manager-intro">
            <div className="rm-header-icon" aria-hidden="true">🔔</div>
            <div><p className="rm-eyebrow">{t("caregiverTools")}</p><h1>{t("patientReminders")}</h1><p>{t("reminderManagerDescription")}</p></div>
          </div>
          <img className="rm-art" src={calendarArt} alt="" />
          <div className="rm-overview" aria-label={t("reminderOverview")}><span className="rm-overview-icon" aria-hidden="true">✓</span><div><strong>{reminders.length}</strong><span>{activeReminderLabel}</span></div></div>
        </header>
        <button type="button" style={{ margin: "12px 0" }}
          onClick={() => document.getElementById("history-title")?.focus()}>
          {t("reminderHistory")} ↓
        </button>

        {message && <div className="rm-notice reminder-notice-success" role="status">{message}</div>}
        {error && <div className="rm-notice reminder-notice-error" role="alert">{error}</div>}

        <div className="rm-care-plan">
          <label className="rm-plan-patient">{t("patient")}
            {patients.length > 1 ? <select value={patientId} disabled={recording || saving}
              onChange={event => setSelected(event.target.value)}>
              {patients.map(item => <option key={item._id} value={item._id}>{item.name} ? {item.patientCode}</option>)}
            </select> : <strong>{patientName}</strong>}
          </label>
          <DailyCarePlan patientId={patientId} readOnly language={language} />
        </div>

        <div className="rm-layout">
          <section className="rm-form-card">
            <div className="rm-heading"><span><Icon name={editingReminder ? "pencil" : "plus"} size={36}/></span>
              <div><h2>{editingReminder ? t("updateReminderDetails") : t("setNewReminder")}</h2><p>{t("reminderFormHelp")}</p></div>
            </div>
            <form ref={formRef} onSubmit={submitReminder}>
              <label>{t("reminderType")}<select name="type" value={form.type} onChange={handleChange}>{Object.entries(types).map(([type,key]) => <option key={type} value={type}>{getIcon(type)}  {t(key)}</option>)}</select></label>
              <label>{t("title")}<input name="title" value={form.title} onChange={handleChange} placeholder={t("exampleMorningMedicine")} /></label>
              <label><span>{t("description")} <small>({t("optional")})</small></span><textarea name="description" value={form.description} onChange={handleChange} placeholder={t("addSimpleInstructions")} /></label>
              <div className="rm-form-row">
                <label><span className="rm-field-label">{t("date")} <span className="rm-optional">{t("optional")}</span></span><input type="date" name="scheduledDate" value={form.scheduledDate} onChange={handleChange} /></label>
                <label><span className="rm-field-label">{t("time")}</span><span className="rm-time-picker"><select aria-label={t("hour")} value={form.scheduledTime.split(":")[0] || ""} onChange={(event) => setTimePart("hour", event.target.value)}><option value="" disabled>{t("hourPlaceholder")}</option>{Array.from({ length: 24 }, (_, hour) => <option key={hour} value={String(hour).padStart(2, "0")}>{String(hour).padStart(2, "0")}</option>)}</select><span aria-hidden="true">:</span><select aria-label={t("minute")} value={form.scheduledTime.split(":")[1] || ""} onChange={(event) => setTimePart("minute", event.target.value)}><option value="" disabled>{t("minutePlaceholder")}</option>{Array.from({ length: 60 }, (_, minute) => <option key={minute} value={String(minute).padStart(2, "0")}>{String(minute).padStart(2, "0")}</option>)}</select></span></label>
              </div>
              <label>{t("repeat")}<span className="rm-repeat"><Icon name="replay" size={21}/><select name="recurrence" value={form.recurrence} onChange={handleChange}><option value="once">{t("once")}</option><option value="daily">{t("everyDay")}</option><option value="weekly">{t("everyWeek")}</option></select></span></label>
              <ReminderVoice key={editingReminder?._id||"new"} existing={editingReminder} value={voice} onChange={setVoice} onBusy={setRecording} language={language} disabled={saving}/>
              <button className="rm-submit-button" type="submit" disabled={!patientId || loading || recording || saving}><Icon name={editingReminder ? "check" : "plus"}/>{editingReminder ? t("saveChanges") : t("createReminder")}</button>
              {editingReminder && <button type="button" className="rm-cancel-button" onClick={cancelEditing}>{t("cancelEditing")}</button>}
            </form>
          </section>

          <section className="rm-list-card">
            <div className="rm-heading">
              <span><Icon name="calendar" size={36}/></span>
              <div><h2>{t("yourCareSchedule")}</h2><p>{patientName && getUIText(language,"scheduleFor",{name:patientName})}</p></div>
              <label className="rm-filter"><Icon name="filter" size={20}/>
                <select aria-label={t("reminderType")} value={filter} onChange={event => setFilter(event.target.value)}>
                  <option value="">{t("reminderTypesAll")}</option>
                  {Object.entries(types).map(([type,key]) => <option key={type} value={type}>{t(key)}</option>)}
                </select>
              </label>
            </div>
            {!visible.length && !loading && <div className="rm-empty"><h3>{t("noReminders")}</h3>
              {filter ? <button onClick={() => setFilter("")}>{t("reminderTypesAll")}</button> : <p>{t("createFirstReminder")}</p>}
            </div>}
            {visible.map(item => <article className={"rm-item " + item.type} key={item._id}>
              <span className="rm-symbol" aria-hidden="true">{getIcon(item.type)}</span>
              <div className="rm-info">
                <h3>{item.title}</h3>
                <strong>{t(types[item.type] || "reminder")}</strong>
                {item.description && <p>{item.description}</p>}
                {item.hasVoice && <p><Icon name="microphone" size={17}/> {pick(language,"Voice attached","ఆడియో జోడించబడింది","आवाज़ जोड़ी गई")}</p>}
                <div className="rm-meta"><span><Icon name="clock" size={20}/>{displayTime(item.scheduledTime, language)}</span>
                  <span><Icon name="replay" size={20}/>{recurrenceLabel(item.recurrence)}</span>
                </div>
                {item.scheduledDate && <time>{new Date(item.scheduledDate).toLocaleDateString(language,{dateStyle:"medium", timeZone:"UTC"})}</time>}
              </div>
              <div className="rm-actions">
                <button onClick={() => startEditing(item)}><Icon name="pencil" size={20}/>{t("edit")}</button>
                <button className="rm-delete" onClick={() => deleteReminder(item._id)}><Icon name="trash" size={20}/>{t("delete")}</button>
              </div>
            </article>)}
          </section>
        </div>
        <ReminderHistory patientId={patientId} language={language} token={token} />
      </main>
    </div>
  );
}

function ReminderHistory({ patientId, language, token }) {
  const t = key => getUIText(language, key);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let controller;
    async function refresh() {
      if (document.hidden) return;
      controller?.abort();
      const request = new AbortController();
      controller = request;
      try {
        const response = await fetch(API_URL + "/api/reminders/" + patientId + "/adherence?history=all", {
          headers: { Authorization: "Bearer " + token }, signal: request.signal,
        });
        if (!response.ok) throw new Error();
        const { history, adherence } = await response.json();
        if (!request.signal.aborted) {
          setData({ totals: history || adherence, logs: adherence.logs, recentOnly: !history });
          setFailed(false);
        }
      } catch {
        if (!request.signal.aborted) setFailed(true);
      }
    }
    const update = event => {
      if (String(event.patientId) === String(patientId)) refresh();
    };
    refresh();
    socket.on("reminder:updated", update);
    socket.on("connect", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(refresh, 60000);
    return () => {
      controller?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      socket.off("connect", refresh);
      socket.off("reminder:updated", update);
    };
  }, [patientId, token]);

  return <section className="rm-history" aria-labelledby="history-title">
    <h2 id="history-title" tabIndex={-1}>{t("reminderHistory")}</h2>
    {failed && <p role="alert">{pick(language, "Couldn’t refresh history.", "చరిత్రను నవీకరించలేకపోయాము.", "इतिहास अपडेट नहीं हुआ।")}</p>}
    {!data && !failed && <p role="status">{t("loadingReminders")}</p>}
    {data && <>
      <p>{data.recentOnly ? pick(language, "Latest 30 records", "తాజా 30 రికార్డులు", "नवीनतम 30 रिकॉर्ड")
        : pick(language, "All recorded reminders", "నమోదైన అన్ని రిమైండర్లు", "सभी दर्ज रिमाइंडर")}</p>
      <div className="rm-counts" aria-live="polite">
        {["completed", "missed"].map(status => <div key={status} className={status}>
          <strong>{data.totals[status]}</strong> {t(status)}
        </div>)}
      </div>
      {!data.logs.length ? <p>{t("noReminderHistory")}</p> : <>
        <h3>{pick(language, "Recent reminders", "ఇటీవలి రిమైండర్లు", "हाल के रिमाइंडर")}</h3>
        {(expanded ? data.logs : data.logs.slice(0, 5)).map(log =>
          <div className="rm-history-row" key={log._id}>
            <div><strong>{log.reminderTitle || log.reminderId?.title || t("reminders")}</strong>
              <time dateTime={log.scheduledFor}>{new Date(log.scheduledFor).toLocaleString(language, {
                dateStyle: "medium", timeStyle: "short",
              })}</time>
            </div>
            <b className={log.status}>{t(log.status)}</b>
          </div>)}
        {data.logs.length > 5 && <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? t("showLess") : pick(language, "Show recent", "ఇటీవలి వివరాలు", "हाल के रिकॉर्ड")} {!expanded && data.logs.length}
        </button>}
      </>}
    </>}
  </section>;
}

export default ReminderManager;

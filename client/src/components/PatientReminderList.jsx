import {MedicationAssistant, RecordedVoice} from "./Medication";
import PatientBack from "./PatientBack";
import {cachedSchedule} from "../offlinePatient";
import ReminderImage from "./ReminderImage";
import PersonalReminder from "./PersonalReminder";
import { useEffect, useState } from "react";
import { API_URL } from "../api";
import { socket } from "../socket";
import { getUIText } from "../uiTranslations";

function PatientReminderList({ onBack, language = "en-IN" }) {
  const t = (key) => getUIText(language, key);
  const [reminders, setReminders] = useState([]);
  const [cached,setCached] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const user = JSON.parse(
    localStorage.getItem("mindset_ner_user") || "null",
  );

  const patientId = user?.patientId;
  const token = localStorage.getItem("mindset_ner_token");

  const loadReminders = async () => {
    if (!patientId || !token) {
      setLoading(false);
      return;
    }

    try {
      setError("");

      if (!navigator.onLine) {
        const saved = await cachedSchedule();
        if (saved) { setCached(true); setReminders(saved); return; }
      }
      const response = await fetch(
        `${API_URL}/api/reminders/${patientId}?medication=1`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || t("failedToLoadReminders"));
      }

      setCached(false);
      setReminders(data.reminders || []);
    } catch (err) {
      const saved = await cachedSchedule().catch(()=>null);
      setCached(true);
      if (saved) setReminders(saved);
      else setError(t("unableToLoadReminders"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReminders();

    const handleFocus = () => loadReminders();
    const handleReminderRefresh = (event) => {
      const update = event.detail;

      if (update?.action === "deleted") {
        setReminders((current) =>
          current.filter((reminder) => reminder._id !== update.reminderId),
        );
      } else if (update?.reminder) {
        setReminders((current) => {
          const exists = current.some(
            (reminder) => reminder._id === update.reminder._id,
          );
          return exists
            ? current.map((reminder) =>
                reminder._id === update.reminder._id
                  ? update.reminder
                  : reminder,
              )
            : [update.reminder, ...current];
        });
      } else {
        loadReminders();
      }
    };

    window.addEventListener("online", handleFocus);
    window.addEventListener("focus", handleFocus);
    window.addEventListener(
      "mindset-ner:reminders-refreshed",
      handleReminderRefresh,
    );

    return () => {
      window.removeEventListener("online", handleFocus);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener(
        "mindset-ner:reminders-refreshed",
        handleReminderRefresh,
      );
    };
  }, []);

  useEffect(() => {
    const handleReminderUpdate = (event) => {
      if (String(event.patientId) === String(patientId)) loadReminders();
    };
    const handleSocketConnect = () => loadReminders();

    socket.on("reminder:updated", handleReminderUpdate);
    socket.on("connect", handleSocketConnect);

    return () => {
      socket.off("reminder:updated", handleReminderUpdate);
      socket.off("connect", handleSocketConnect);
    };
  }, [patientId]);

  const getIcon = (type) => {
    if (type === "medicine") return "💊";
    if (type === "hydration") return "💧";
    if (type === "daily_activity") return "🌿";
    if (type === "appointment") return "🏥";
    return "🔔";
  };

  const getLabel = (type) => {
    if (type === "medicine") return t("medicine");
    if (type === "hydration") return t("hydration");
    if (type === "daily_activity") return t("dailyActivity");
    if (type === "appointment") return t("appointment");
    return t("reminder");
  };

  const getRecurrence = (recurrence) => {
    if (recurrence === "daily") return t("everyDay");
    if (recurrence === "weekly") return t("everyWeek");
    return t("once");
  };

  const activeReminders = reminders.filter((reminder) => reminder.active);
  const activeReminderLabel = activeReminders.length === 1
    ? t("activeReminder")
    : t("activeReminders");

  if (loading) {
    return (
      <div className="dashboard-page patient-reminder-page">
        <PatientBack className="back-button" onClick={onBack}>
          ← {t("back")}
        </PatientBack>

        <div className="dashboard-loading">
          {t("loadingReminders")}
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page patient-reminder-page">
      <header className="patient-section-bar">
        <h1>{t("myReminders")}</h1>
        <span className="patient-count">{activeReminders.length} {activeReminderLabel}</span>
        <PatientBack type="button" onClick={onBack}>← {t("back")}</PatientBack>
      </header>
      <p className="patient-intro">{t("reminderPageDescription")}</p>

      <MedicationAssistant key={patientId} items={activeReminders} language={language} cached={cached}/>
      <PersonalReminder patientId={patientId} language={language} t={t} getLabel={getLabel}/>
      {error && (
        <div className="reminder-error">
          {error}
        </div>
      )}

      {!error && activeReminders.length === 0 && (
        <div className="empty-reminders-card">
          <div className="empty-reminders-icon">🔔</div>

          <h2>{t("noReminders")}</h2>


        </div>
      )}

      <div className="patient-reminders-list">
        {activeReminders.map((reminder) => (
          <div
            className="patient-reminder-list-card"
            key={reminder._id}
          >
            <div className="patient-reminder-list-icon">
              {getIcon(reminder.type)}
            </div>

            <div className="patient-reminder-list-content">
              <span className="patient-reminder-list-type">
                {getLabel(reminder.type)}
              </span>

              <h2>{reminder.title}</h2>
              <ReminderImage item={reminder} language={language}/>

              {reminder.description && (
                <p>{reminder.description}</p>
              )}

              {reminder.type==="medicine" && reminder.hasVoice && <RecordedVoice key={reminder.updatedAt} item={reminder} language={language}/>}
              <div className="patient-reminder-list-details">
                <span>🕐 {reminder.scheduledTime}</span>

                <span>
                  🔁 {getRecurrence(reminder.recurrence)}
                  {reminder.recurrence==="once" && reminder.scheduledDate && " · "+new Date(reminder.scheduledDate).toLocaleDateString(language)}
                  {reminder.recurrence==="weekly" && reminder.daysOfWeek?.length>0 && " · "+reminder.daysOfWeek.map(day=>new Date(2026,0,4+day).toLocaleDateString(language,{weekday:"long"})).join(", ")}
                </span>
              </div>
            </div>
            <span className="patient-reminder-active-status">{t("active")}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default PatientReminderList;

import CaregiverJourney, { HomeSettings } from "../safety/CaregiverJourney";
import "./CarePlan.css";
import { activities, localized } from "./mindActivityContent";
import { average, elapsed, mindSessions, mindTypes, outcome } from "../utils/mindSessions";
import { WorkspaceIcon } from "./WorkspaceShell";
import { useEffect, useRef, useState } from "react";
import { API_URL } from "../api";
import { socket } from "../socket";
import CaregiverEmergencyAlerts from "./CaregiverEmergencyAlerts";
import MindActivityManager from "./MindActivityManager";
import CaregiverHistory from "./CaregiverHistory";
import DailyCarePlan from "./DailyCarePlan";
import PatientAvatar from "./PatientAvatar";
import { getUIText } from "../uiTranslations";
import CognitivePerformance from "./CognitivePerformance";
import { inPeriod } from "../utils/performancePeriod";

function CaregiverDashboard({ onBack, onSafety, onContact, language = "en-IN", section = "progress" }) {
  const t = (key) => getUIText(language, key);
  const activityLabel = key => localized(activities[key], language) || key;
  const statusLabel = (value) => {
    switch (String(value)) {
      case "Needs Attention": return t("needsAttention");
      case "Monitor": return t("monitor");
      case "Stable": return t("stable");
      case "Improving": return t("improving");
      case "Declining": return t("declining");
      case "High": case "high": return t("high");
      case "Medium": case "medium": return t("medium");
      case "Moderate": case "moderate": return t("moderate");
      case "Low": case "low": return t("low");
      case "Insufficient data": return t("insufficientData");
      case "completed": return t("completed");
      case "dismissed": return t("dismissed");
      case "pending": return t("pending");
      case "Strong Performance": return t("strongPerformance");
      case "Needs Support": return t("needsSupport");
      case "Needs Monitoring": return t("needsMonitoring");
      case "Generally Improving": return t("generallyImproving");
      case "Generally Stable": return t("generallyStable");
      default: return value;
    }
  };
  const moodLabel = (mood, fallback) => ({ happy: t("moodHappy"), okay: t("moodOkay"), neutral: t("moodNeutral"), worried: t("moodWorried"), sad: t("moodSad") }[mood] || fallback || mood);
  const localizedParams = (params = {}) => Object.fromEntries(Object.entries(params || {}).map(([key, value]) => [key, key === "activityCode" ? activityLabel(value) : key === "moodCode" ? moodLabel(value) : key === "status" ? statusLabel(value) : value]));
  const localizedValue = (item, field) => {
    const code = item?.[`${field}Code`];
    const text = code ? getUIText(language, code, localizedParams(item?.[`${field}Params`])) : item?.[field];
    return field === "reason" && item?.reasonSuffixCode ? `${text} ${getUIText(language, item.reasonSuffixCode, localizedParams(item.reasonSuffixParams))}` : text;
  };
  const [patient, setPatient] = useState(null);
  const [connectedPatients, setConnectedPatients] = useState([]);
  const selectedPatientId = useRef(null);
  const dashboardRequest = useRef(0);
  const [routineHistory,setRoutineHistory]=useState([]);
  const [sessions, setSessions] = useState([]);
  const [adherence, setAdherence] = useState(null);
  const [cognitiveRisk, setCognitiveRisk] = useState(null);
  const [actionPlan, setActionPlan] = useState(null);
  const [actionPlanUpdating, setActionPlanUpdating] = useState("");
  const [loading, setLoading] = useState(true);

  const [progressRange, setProgressRange] = useState("14");

  const [moodEntries, setMoodEntries] = useState([]);
  const latestMood = moodEntries.find(entry => String(entry.patientId) === String(patient?._id));
  const overallStatus = {
    status: actionPlan?.status || "Monitor",
    level: actionPlan?.status === "Needs Attention" ? "danger" : actionPlan?.status === "Stable" ? "good" : "monitor",
  };
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    const request = ++dashboardRequest.current;
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("mindset_ner_token");

      if (!token) {
        throw new Error(t("authenticationRequired"));
      }

      // Get only patients connected to this caregiver
      // Get only patients connected to this caregiver
      const connectionsResponse = await fetch(
          `${API_URL}/api/connections/my-patients`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const connectionsData = await connectionsResponse.json();

      if (!connectionsResponse.ok) {
        throw new Error(
          connectionsData.message || t("failedToLoadConnectedPatients"),
        );
      }

      if (!connectionsData.patients || connectionsData.patients.length === 0) {
        throw new Error(
          t("noAcceptedConnectedPatients"),
        );
      }

      // Use the connected patient
      const patients = connectionsData.patients.map((entry) => entry.patient).filter(Boolean);
      const currentPatient = patients.find((entry) => entry._id === selectedPatientId.current) || patients[0];
      if (!currentPatient) throw new Error(t("noAcceptedConnectedPatients"));

      const patientId = currentPatient._id;

      const get = async (path, optional = false) => {
        const response = await fetch(API_URL + "/api/" + path, { headers: { Authorization: "Bearer " + token } });
        if (!response.ok || !response.headers.get("content-type")?.includes("json")) {
          if (optional) return null;
          throw new Error(t("failedToLoadDashboardAnalytics"));
        }
        return response.json();
      };
      const [games, visits, adherenceData, risk, actionPlanData, moodData] = await Promise.all([
        get("games/sessions/" + patientId + "?scope=mind"),
        get("mind-activities/" + patientId + "/engagement?history=all"),
        get("reminders/" + patientId + "/adherence"),
        get("analytics/cognitive-risk/" + patientId + "?scope=mind", true),
        get("caregiver-action-plan/" + patientId, true),
        get("moods/" + patientId, true),
      ]);
      if (request !== dashboardRequest.current) return;
      setConnectedPatients(patients);
      setPatient(currentPatient);
      setMoodEntries(moodData?.moods || []);
      setRoutineHistory(visits.entries.filter(x=>x.gameType==="routineRecall").map(x=>({...x,id:x._id,scored:false,hintsUsed:x.hints})));
      setSessions(mindSessions(games.sessions, visits.entries));
      setAdherence(adherenceData.adherence);
      setCognitiveRisk(risk?.success && risk.activityTrends.every(item => item.gameType === "familyFamiliarity") ? risk : null);
      setActionPlan(actionPlanData?.success ? {
        ...actionPlanData,
        pendingActions: actionPlanData.pendingActions || actionPlanData.actions?.filter((action) => action.status === "pending") || [],
        historyActions: actionPlanData.historyActions || actionPlanData.history?.filter((action) => action.status === "completed" || action.status === "dismissed") || [],
      } : null);
    } catch (err) {
      console.error(err);
      if (request === dashboardRequest.current) setError(err.message || t("unableToLoadPatientInformation"));
    } finally {
      if (request === dashboardRequest.current) setLoading(false);
    }
  };

  const updateActionPlanStatus = async (action, status) => {
    if (!patient?._id) return;
    try {
      setActionPlanUpdating(action.actionKey);
      const token = localStorage.getItem("mindset_ner_token");
      const response = await fetch(
        `${API_URL}/api/caregiver-action-plan/${patient._id}/actions/${encodeURIComponent(action.actionKey)}`,
        { method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ status, action: { actionType: action.actionType, recommendation: action.recommendation, reason: action.reason, recommendationCode: action.recommendationCode, recommendationParams: action.recommendationParams, reasonCode: action.reasonCode, reasonParams: action.reasonParams, reasonSuffixCode: action.reasonSuffixCode, priority: action.priority } }) },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || t("unableToUpdateAction"));
      if (data.action?.status !== status) {
        throw new Error(t("actionNotSaved"));
      }
      setActionPlan((current) => {
        if (!current) return current;
        const pendingActions = current.pendingActions.filter(
          (pendingAction) => pendingAction.actionKey !== action.actionKey,
        );
        return {
          ...current,
          pendingActions,
          historyActions: [data.action, ...current.historyActions.filter((historyAction) => historyAction.actionKey !== action.actionKey)]
            .sort((a, b) => new Date(b.completedAt || b.dismissedAt || b.updatedAt) - new Date(a.completedAt || a.dismissedAt || a.updatedAt)),
          status: pendingActions.length === 0 ? "Monitor" : current.status,
          summary: pendingActions.length === 0
            ? t("allRecommendedActionsHandled")
            : current.summary,
        };
      });
    } catch (err) {
      setError(err.message || t("unableToUpdateAction"));
    } finally {
      setActionPlanUpdating("");
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);
  useEffect(() => {
    const handleRequestAccepted = () => loadDashboard();

    socket.on("caregiverRequest:accepted", handleRequestAccepted);
    return () => socket.off("caregiverRequest:accepted", handleRequestAccepted);
  }, []);
  useEffect(() => {
    if (!patient?._id) return;

    const handleMoodUpdate = (mood) => {
      if (String(mood.patientId) !== String(patient._id)) {
        return;
      }

      if (mood.moodEntry) setMoodEntries([mood.moodEntry]);

      loadDashboard();
    };

    socket.on("mood:updated", handleMoodUpdate);

    return () => {
      socket.off("mood:updated", handleMoodUpdate);
    };
  }, [patient?._id]);

  useEffect(() => {
    if (!patient?._id) return;

    const handleActivityUpdate = (activity) => {
      if (String(activity.patientId) !== String(patient._id)) {
        return;
      }

      console.log("REAL-TIME ACTIVITY UPDATE:", activity);

      loadDashboard();
    };

    socket.on("activity:updated", handleActivityUpdate);

    return () => {
      socket.off("activity:updated", handleActivityUpdate);
    };
  }, [patient?._id]);
  useEffect(() => {
    if (!patient?._id) return;

    const handleReminderUpdate = (event) => {
      if (String(event.patientId) === String(patient._id)) {
        loadDashboard();
      }
    };

    socket.on("reminder:updated", handleReminderUpdate);
    return () => socket.off("reminder:updated", handleReminderUpdate);
  }, [patient?._id]);
  useEffect(() => {
    if (!patient?._id) return undefined;

    let cancelled = false;

    const refreshMoods = async () => {
      try {
        const token = localStorage.getItem("mindset_ner_token");
        if (!token) return;

        const response = await fetch(
          `${API_URL}/api/moods/${patient._id}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );

        if (!response.ok) return;

        const data = await response.json();
        if (!cancelled) setMoodEntries(data.moods || []);
      } catch (error) {
        console.error("Failed to refresh patient mood:", error);
      }
    };

    refreshMoods();
    const refreshTimer = window.setInterval(refreshMoods, 10000);
    window.addEventListener("focus", refreshMoods);

    return () => {
      cancelled = true;
      window.clearInterval(refreshTimer);
      window.removeEventListener("focus", refreshMoods);
    };
  }, [patient?._id]);

  if (loading) {
    return (
      <div className="dashboard-page">
        <div className="dashboard-loading">{t("loading")}</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-page">
        {onBack && <button className="back-button" onClick={onBack}>
          ← {t("back")}
        </button>}

        <div className="dashboard-error">{error}</div>
      </div>
    );
  }

  const formatDateTime = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    const locale = { "en-IN": "en-IN", "hi-IN": "hi-IN", "te-IN": "te-IN" }[language] || "en-IN";
    return `${date.toLocaleDateString(locale)} • ${date.toLocaleTimeString(locale, {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  };

  const selected = sessions.filter(item => inPeriod(item.createdAt, progressRange));
  const overallProgress = selected.filter(item => item.scored && !outcome(item)).reverse();
  const exportPatientAnalysisPdf = () => {
    if (!patient) return;
    const escapeHtml = (value) => String(value ?? "—").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    const activityRows = mindTypes.map(type => {
      const items = selected.filter(item => item.gameType === type);
      return `<tr><td>${escapeHtml(activityLabel(type))}</td><td>${items.length}</td><td>${elapsed(items)}</td><td>${average(items)}</td></tr>`;
    }).join("");
    const actions = actionPlan?.pendingActions?.length ? actionPlan.pendingActions.map((action) => `<li><strong>${escapeHtml(localizedValue(action, "recommendation"))}</strong> (${escapeHtml(statusLabel(action.priority))} ${t("prioritySuffix")})<br>${escapeHtml(localizedValue(action, "reason"))}</li>`).join("") : `<li>${t("noPendingCaregiverActions")}</li>`;
    const progressGraph = overallProgress.length ? (() => {
      const width = 680; const height = 230; const left = 42; const right = 16; const top = 16; const bottom = 35;
      const chartWidth = width - left - right; const chartHeight = height - top - bottom;
      const points = overallProgress.map((item, index) => {
        const x = left + (overallProgress.length === 1 ? chartWidth / 2 : (index * chartWidth) / (overallProgress.length - 1));
        const accuracy = Math.max(0, Math.min(100, Number(item.accuracy) || 0));
        return { x, y: top + ((100 - accuracy) * chartHeight) / 100, accuracy, label: item.game || String(index + 1) };
      });
      const polyline = points.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
      const grids = [0, 25, 50, 75, 100].map((value) => { const y = top + ((100 - value) * chartHeight) / 100; return `<line x1="${left}" y1="${y}" x2="${width - right}" y2="${y}" stroke="#dfe9df"/><text x="4" y="${y + 4}" fill="#607366" font-size="10">${value}%</text>`; }).join("");
      const dots = points.map((point) => `<circle cx="${point.x}" cy="${point.y}" r="3.5" fill="#fff" stroke="#2f8b46" stroke-width="2"><title>${escapeHtml(point.label)}: ${point.accuracy}%</title></circle>`).join("");
      return `<h2>${t("overallProgressGraph")}</h2><p class="muted">${t("graphAccuracyDescription")} ${escapeHtml(section === "progress" ? t(({7:"weekRange",14:"twoWeeks",30:"monthRange",all:"anyDate"})[progressRange]) : `10 ${t("recentSessions")}`)}.</p><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${t("overallCognitivePerformanceGraph")}" style="width:100%;height:auto;border:1px solid #dfe9df;border-radius:8px;background:#fbfefb">${grids}<polyline points="${polyline}" fill="none" stroke="#2f8b46" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${dots}<text x="${left}" y="${height - 10}" fill="#607366" font-size="10">${escapeHtml(points[0].label)}</text><text x="${width - right}" y="${height - 10}" fill="#607366" font-size="10" text-anchor="end">${escapeHtml(points[points.length - 1].label)}</text></svg>`;
    })() : `<h2>${t("overallProgressGraph")}</h2><p>${t("noCompletedSessionsForGraph")}</p>`;
    const reportWindow = window.open("", "_blank");
    if (!reportWindow) { window.alert(t("allowPopupsToExportPdf")); return; }
    reportWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(patient.name)} - ${t("patientAnalysis")}</title><style>@page{size:A4;margin:16mm}*{box-sizing:border-box}body{color:#183a25;font:14px/1.5 Arial,sans-serif}h1{margin:0;font-size:26px}h2{margin:24px 0 8px;color:#28663d;font-size:17px;border-bottom:1px solid #d5e5d6;padding-bottom:5px}p{margin:5px 0}.muted{color:#647568}.status{display:inline-block;margin-top:12px;padding:6px 10px;border-radius:12px;background:#fff0ed;color:#b74535;font-weight:bold}.summary{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:15px}.box{padding:11px;border:1px solid #d7e6d8;border-radius:8px;background:#f8fcf7}table{width:100%;border-collapse:collapse}th,td{padding:8px;border-bottom:1px solid #dfe9df;text-align:left}th{background:#edf7ec}ul{margin:8px 0;padding-left:20px}li{margin:8px 0}footer{margin-top:28px;color:#6b7c6e;font-size:11px}@media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style></head><body><h1>${t("patientAnalysis")}</h1><p class="muted">${t("generated")} ${escapeHtml(new Date().toLocaleString())}</p><div class="summary"><div class="box"><strong>${t("patient")}</strong><br>${escapeHtml(patient.name)}<br><span class="muted">${t("code")}: ${escapeHtml(patient.patientCode)}</span></div><div class="box"><strong>${t("overallStatus")}</strong><br><span class="status">${escapeHtml(statusLabel(overallStatus.status))}</span></div></div><h2>${t("gameSummary")}</h2><p>${t(({7:"weekRange",14:"twoWeeks",30:"monthRange",all:"anyDate"})[progressRange])}</p><table><thead><tr><th>${t("activity")}</th><th>${t("perfSessions")}</th><th>${t("timeSpent")}</th><th>${t("accuracy")}</th></tr></thead><tbody>${activityRows}</tbody></table><h2>${t("historyGames")} · ${t("accuracy")}</h2>${progressGraph}<h2>${t("predictiveCognitiveAnalytics")}</h2><p><strong>${t("familyRisk")}:</strong> ${escapeHtml(statusLabel(cognitiveRisk?.riskLevel || t("notAvailable")))} &nbsp; <strong>${t("confidence")}:</strong> ${escapeHtml(cognitiveRisk?.confidence ?? "—")}${cognitiveRisk?.confidence != null ? "%" : ""}</p><p>${escapeHtml(cognitiveRisk?.explanation || t("insufficientData"))}</p><h2>${t("dailyWellbeing")}</h2><p><strong>${t("latestMood")}:</strong> ${escapeHtml(latestMood?.mood || t("noMoodCheckRecorded"))}${latestMood?.createdAt ? ` (${escapeHtml(formatDateTime(latestMood.createdAt))})` : ""}</p><p><strong>${t("reminderAdherence")}:</strong> ${adherence ? `${escapeHtml(adherence.adherenceRate)}% (${escapeHtml(adherence.completed)} ${t("completed")}, ${escapeHtml(adherence.missed)} ${t("missed")})` : t("noReminderDataAvailable")}</p><h2>${t("caregiverActionPlan")}</h2><ul>${actions}</ul><footer>${t("reportDisclaimer")}</footer><script>window.onload=()=>window.print();</script></body></html>`);
    reportWindow.document.close();
  };

  const heading = {
    mind: "historyGames",
    progress: "caregiverDashboard",
    safety: "patientSafety",
    history: "history",
  }[section] || "caregiverDashboard";

  return (
    <main className={`dashboard-page caregiver-redesign ${section === "safety" ? "safety-page" : section === "history" ? "history-page" : section === "progress" ? "performance-page" : section === "mind" ? "activity-admin-page" : ""}`}>
      <div className="caregiver-shell">
        {onBack && <button className="caregiver-back" onClick={onBack}>
          ← <span>{t("back")}</span>
        </button>}

        <div className="caregiver-heading-row">
          <div>
            {section === "safety" && <span className="safety-icon"><WorkspaceIcon name="shield" size={44} /></span>}
            {section === "history" && <WorkspaceIcon name="calendar" size={48} />}
            {section === "progress" && <span className="perf-icon"><WorkspaceIcon name="brain" size={40}/></span>}
            {section === "mind" && <span className="plan-icon"><WorkspaceIcon name="brain" size={42}/></span>}
            <h1>{t(heading)}</h1>
            {section === "mind" && <p>{t("adminIntro")}</p>}
            {section === "progress" && <p>{t("performanceIntro")}</p>}
            {section === "history" && <p>{t("historyIntro")}</p>}
            {section === "safety" && <p>{t("safetyIntro")}</p>}

          </div>
          <div className="caregiver-heading-actions">
            {patient && (section !== "safety" || connectedPatients.length > 1) && <label className="workspace-patient-picker">
              <span>{t("patient")}</span>
              <select value={patient._id} onChange={(event) => {
                selectedPatientId.current = event.target.value;
                loadDashboard();
              }}>
                {connectedPatients.map((entry) => <option key={entry._id} value={entry._id}>{entry.name}</option>)}
              </select>
            </label>}
            {section === "progress" && <button className="export-analysis-button" type="button" onClick={exportPatientAnalysisPdf}>{section === "progress" && <WorkspaceIcon name="download"/>}{t("exportAnalysisPdf")}</button>}
          {section === "progress" && <label className="perf-range">
            <WorkspaceIcon name="calendar" size={20}/>
            <select aria-label={t("progressChartRange")} value={progressRange} onChange={event => setProgressRange(event.target.value)}>
              <option value="7">{t("weekRange")}</option>
              <option value="14">{t("twoWeeks")}</option>
              <option value="30">{t("monthRange")}</option>
              <option value="all">{t("anyDate")}</option>
            </select>
          </label>}
          </div>
        </div>

        {patient && (
          <section className="patient-overview-card">
            <div className="patient-identity">
              <PatientAvatar className="patient-initial" patientId={patient._id} name={patient.name} photoUpdatedAt={patient.profilePhotoUpdatedAt} />
              <div>
                <h2>{patient.name}</h2>
                <p>{t("patientCode")}: {patient.patientCode || "—"}</p>
                <span className="active-badge">● {t("active")}</span>
              </div>
            </div>
            <div className={`patient-status-pill ${overallStatus.level}`}>
              <span>{["history", "safety", "progress", "mind"].includes(section) ? <WorkspaceIcon name="bell" size={26} /> : "●"}</span>
              <div>
                <strong>{statusLabel(overallStatus.status)}</strong>
                <small>{t("overallStatus")}</small>
              </div>
            </div>
          </section>
        )}

        {section === "mind" && patient && <MindActivityManager key={patient._id} patientName={patient.name} sessions={sessions} patientId={patient._id} language={language} />}
        {section === "mind" && patient && (
          <header className="activity-plan-heading">
            <span className="plan-icon"><WorkspaceIcon name="calendar" size={30} /></span>
            <div><h2>{t("carePlan")}</h2><p>{t("planIntro")}</p></div>
          </header>
        )}
        {patient && ["progress", "mind"].includes(section) && (
          <section className="care-mood-summary" aria-live="polite">
            <div>
              <h2>{t("latestMood")}</h2>
              {latestMood && <time dateTime={latestMood.createdAt}>{formatDateTime(latestMood.createdAt)}</time>}
            </div>
            <strong>{latestMood ? moodLabel(latestMood.mood, latestMood.label) : t("noMoodCheckRecorded")}</strong>
          </section>
        )}
        {patient && section==="progress" && <CaregiverJourney key={`journey-${patient._id}`} patient={patient} language={language} compact onSafety={onSafety} onContact={onContact}/>}
        {section === "progress" && patient && (
          <CognitivePerformance key={patient._id} sessions={sessions} language={language}
            range={progressRange} adherence={adherence} risk={cognitiveRisk}
            statusLabel={statusLabel} />
        )}
        {section === "mind" && patient && <DailyCarePlan key={`plan-${patient._id}`} patientId={patient._id} readOnly adherence={adherence} language={language} />}
        {section === "safety" && patient && <HomeSettings key={patient._id} id={patient._id} language={language} />}
        {section === "safety" && patient && <CaregiverEmergencyAlerts onContact={onContact}
          onZoneSaved={safeZone => setPatient(current => current?._id === patient._id ? {...current,safeZone} : current)} key={`safety-${patient._id}`} patient={patient} language={language} />}
        {section === "mind" && patient && actionPlan && (
          <section className="plan-panel plan-actions">
            <header>
              <span className="plan-icon"><WorkspaceIcon name="list" size={30}/></span>
              <div><h2>{t("planOverview")}</h2><p>{localizedValue(actionPlan, "summary")}</p></div>
              <strong className="plan-status">{t("currentStatus")} · {statusLabel(actionPlan.status)}</strong>
            </header>
            {actionPlan.pendingActions.length ? (
              <div className="plan-recommendations">
                {actionPlan.pendingActions.map((action) => (
                  <article className={`plan-recommendation ${action.priority}`} key={action.actionKey}>
                    <div className="plan-priority"><span>{statusLabel(action.priority)}</span><b>{statusLabel(action.status)}</b></div>
                    <div className="plan-copy"><h3>{localizedValue(action, "recommendation")}</h3><p><strong>{t("reason")}: </strong>{localizedValue(action, "reason")}</p></div>
                    <div className="plan-buttons">
                      <button type="button" disabled={actionPlanUpdating === action.actionKey} onClick={() => updateActionPlanStatus(action, "completed")}><WorkspaceIcon name="check" size={19}/>{t("markCompleted")}</button>
                      <button type="button" className="dismiss" disabled={actionPlanUpdating === action.actionKey} onClick={() => updateActionPlanStatus(action, "dismissed")}>{t("dismiss")}</button>
                    </div>
                  </article>
                ))}
              </div>
            ) : null}
            {actionPlan.historyActions.length > 0 && (
              <div className="action-plan-history">
                <h3>{t("history")}</h3>
                {actionPlan.historyActions.map((item) => (
                  <div key={item._id} className={item.status}>
                    <strong>{item.status === "completed" ? "✓" : "✕"} {localizedValue(item, "recommendation")}</strong>
                    <span>{statusLabel(item.status)} • {statusLabel(item.priority)} {t("priority")}</span>
                    <small>{statusLabel(item.status)}: {formatDateTime(item.completedAt || item.dismissedAt)}</small>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
        {section === "progress" && cognitiveRisk && (
          <details className="caregiver-card cognitive-risk-card">
            <summary>{t("predictiveCognitiveAnalytics")}</summary>
            <div className="caregiver-section-heading">
              <p className="eyebrow">{t("predictive").toUpperCase()}</p>
              <h2>🧠 {t("historyGames")} · {t("trend")}</h2>
              <p>{t("analyticsNote")}</p>
            </div>
            {!cognitiveRisk.sufficientData ? (
              <p className="cognitive-risk-insufficient">{t("insufficientData")} — {localizedValue(cognitiveRisk, "explanation")} ({cognitiveRisk.dataPoints} {t("completedSessionsAvailable")})</p>
            ) : (
              <>
                <div className="cognitive-risk-summary"><div><small>{t("overallTrend")}</small><strong className={cognitiveRisk.overallStatus.toLowerCase()}>{statusLabel(cognitiveRisk.overallStatus)}</strong></div><div><small>{t("riskLevel")}</small><strong className={cognitiveRisk.riskLevel.toLowerCase()}>{statusLabel(cognitiveRisk.riskLevel)}</strong></div><div><small>{t("confidence")}</small><strong>{cognitiveRisk.confidence}%</strong></div><div><small>{t("dataAvailable")}</small><strong>{cognitiveRisk.dataPoints} {t("recentSessions")}</strong></div></div>
                <p className="cognitive-risk-explanation">{localizedValue(cognitiveRisk, "explanation")}</p>
                <div className="cognitive-risk-trends">{cognitiveRisk.activityTrends.map((trend) => <div key={trend.gameType}><strong>{activityLabel(trend.activityCode || trend.name)}</strong><span className={trend.status.toLowerCase().replace(" ", "-")}>{statusLabel(trend.status)}</span>{trend.accuracyChange != null && <small>{trend.previousAccuracy}% → {trend.recentAccuracy}% ({trend.accuracyChange > 0 ? "+" : ""}{trend.accuracyChange}%)</small>}</div>)}</div>
              </>
            )}
          </details>
        )}
        {section === "history" && patient && (
          <CaregiverHistory key={patient._id} patientId={patient._id} sessions={[...sessions,...routineHistory.filter(x=>String(x.patientId)===String(patient._id))].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt))}
            adherence={adherence} language={language} />
        )}
      </div>
    </main>
  );
}

export default CaregiverDashboard;


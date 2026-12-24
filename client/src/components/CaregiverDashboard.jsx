import { createPortal } from "react-dom";
import CaregiverJourney, { HomeSettings } from "../safety/CaregiverJourney";
import "./CarePlan.css";
import { activities, localized } from "./mindActivityContent";
import { average, elapsed, mindSessions, reportTypes, outcome } from "../utils/mindSessions";
import { WorkspaceIcon } from "./WorkspaceShell";
import { useEffect, useRef, useState } from "react";
import { API_URL } from "../api";
import { socket } from "../socket";
import CaregiverEmergencyAlerts from "./CaregiverEmergencyAlerts";
import MindActivityManager from "./MindActivityManager";
import PatientAvatar from "./PatientAvatar";
import { getUIText } from "../uiTranslations";
import CognitivePerformance from "./CognitivePerformance";
import { inPeriod } from "../utils/performancePeriod";

function CaregiverDashboard({ pickerSlot, onBack, onSafety, language = "en-IN", section = "progress" }) {
  const t = (key) => getUIText(language, key);
  const activityLabel = key => localized(activities[key], language) || key;
  const [patient, setPatient] = useState(null);
  const [connectedPatients, setConnectedPatients] = useState([]);
  const selectedPatientId = useRef(null);
  const dashboardRequest = useRef(0);
  const [report, setReport] = useState(null);
  const sessions = report?.patientId === patient?._id ? report?.sessions || [] : [];
  const [adherence, setAdherence] = useState(null);
  const [loading, setLoading] = useState(true);

  const [progressRange, setProgressRange] = useState("14");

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

      const get = async (path) => {
        const response = await fetch(API_URL + "/api/" + path, { headers: { Authorization: "Bearer " + token } });
        if (!response.ok || !response.headers.get("content-type")?.includes("json")) {
          throw new Error(t("failedToLoadDashboardAnalytics"));
        }
        return response.json();
      };
      const adherenceData = await get("reminders/" + patientId + "/adherence");
      if (request !== dashboardRequest.current) return;
      setConnectedPatients(patients);
      setPatient(currentPatient);

      setAdherence(adherenceData.adherence);
    } catch (err) {
      console.error(err);
      if (request === dashboardRequest.current) setError(err.message || t("unableToLoadPatientInformation"));
    } finally {
      if (request === dashboardRequest.current) setLoading(false);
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

    if (section !== "progress") return;
    const patientId = patient._id;
    let controller;
    async function refresh() {
      if (document.hidden) return;
      controller?.abort();
      const request = new AbortController();
      controller = request;
      const get = async path => {
        const response = await fetch(API_URL + "/api/" + path, {
          signal: request.signal,
          headers: { Authorization: "Bearer " + localStorage.getItem("mindset_ner_token") },
        });
        if (!response.ok) throw new Error("Session request failed");
        return response.json();
      };
      try {
        const [games, visits] = await Promise.all([
          get("games/sessions/" + patientId),
          get("mind-activities/" + patientId + "/engagement?history=all"),
        ]);
        if (!request.signal.aborted) setReport({ patientId, sessions: mindSessions(games.sessions, visits.entries) });
      } catch {
        if (!request.signal.aborted) setReport({ patientId, failed: true });
      }
    }
    const handleActivityUpdate = event => {
      if (String(event.patientId) === String(patientId)) refresh();
    };
    refresh();
    socket.on("activity:updated", handleActivityUpdate);
    socket.on("connect", refresh);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(refresh, 60000);
    return () => {
      controller?.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      socket.off("connect", refresh);
      socket.off("activity:updated", handleActivityUpdate);
    };
  }, [patient?._id, section]);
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

  const selected = sessions.filter(item => inPeriod(item.createdAt, progressRange));
  const overallProgress = selected.filter(item => item.scored && !outcome(item)).reverse();
  const exportPatientAnalysisPdf = () => {
    if (!patient) return;
    const escapeHtml = (value) => String(value ?? "—").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    const activityRows = reportTypes(selected).map(type => {
      const items = selected.filter(item => item.gameType === type);
      return `<tr><td>${escapeHtml(activityLabel(type))}</td><td>${items.length}</td><td>${elapsed(items)}</td><td>${average(items)}</td></tr>`;
    }).join("");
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
    reportWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(patient.name)} - ${t("patientAnalysis")}</title><style>@page{size:A4;margin:16mm}*{box-sizing:border-box}body{color:#183a25;font:14px/1.5 Arial,sans-serif}h1{margin:0;font-size:26px}h2{margin:24px 0 8px;color:#28663d;font-size:17px;border-bottom:1px solid #d5e5d6;padding-bottom:5px}p{margin:5px 0}.muted{color:#647568}.status{display:inline-block;margin-top:12px;padding:6px 10px;border-radius:12px;background:#fff0ed;color:#b74535;font-weight:bold}.summary{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:15px}.box{padding:11px;border:1px solid #d7e6d8;border-radius:8px;background:#f8fcf7}table{width:100%;border-collapse:collapse}th,td{padding:8px;border-bottom:1px solid #dfe9df;text-align:left}th{background:#edf7ec}ul{margin:8px 0;padding-left:20px}li{margin:8px 0}footer{margin-top:28px;color:#6b7c6e;font-size:11px}@media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style></head><body><h1>${t("patientAnalysis")}</h1><p class="muted">${t("generated")} ${escapeHtml(new Date().toLocaleString())}</p><div class="summary"><div class="box"><strong>${t("patient")}</strong><br>${escapeHtml(patient.name)}<br><span class="muted">${t("code")}: ${escapeHtml(patient.patientCode)}</span></div></div><h2>${t("gameSummary")}</h2><p>${t(({7:"weekRange",14:"twoWeeks",30:"monthRange",all:"anyDate"})[progressRange])}</p><table><thead><tr><th>${t("activity")}</th><th>${t("perfSessions")}</th><th>${t("timeSpent")}</th><th>${t("accuracy")}</th></tr></thead><tbody>${activityRows}</tbody></table><h2>${t("historyGames")} · ${t("accuracy")}</h2>${progressGraph}<h2>${t("dailyWellbeing")}</h2><p><strong>${t("reminderAdherence")}:</strong> ${adherence ? `${escapeHtml(adherence.adherenceRate)}% (${escapeHtml(adherence.completed)} ${t("completed")}, ${escapeHtml(adherence.missed)} ${t("missed")})` : t("noReminderDataAvailable")}</p><footer>${t("reportDisclaimer")}</footer><script>window.onload=()=>window.print();</script></body></html>`);
    reportWindow.document.close();
  };

  const heading = {
    mind: "historyGames",
    progress: "caregiverDashboard",
    safety: "patientSafety",
  }[section] || "caregiverDashboard";

  const picker = patient && <label className="workspace-patient-picker">
              {pickerSlot && <PatientAvatar className="admin-portrait" patientId={patient._id} name={patient.name} photoUpdatedAt={patient.profilePhotoUpdatedAt}/>}
              <span>{pickerSlot && language === "en-IN" ? "Managing patient" : t("patient")}</span>
              <select value={patient._id} onChange={(event) => {
                selectedPatientId.current = event.target.value;
                loadDashboard();
              }}>
                {connectedPatients.map((entry) => <option key={entry._id} value={entry._id}>{entry.name}</option>)}
              </select>
            </label>;
  return (
    <main className={`dashboard-page caregiver-redesign ${section === "safety" ? "safety-page" : section === "progress" ? "performance-page" : section === "mind" ? "activity-admin-page" : ""}`}>
      <div className="caregiver-shell">
        {onBack && <button className="caregiver-back" onClick={onBack}>
          ← <span>{t("back")}</span>
        </button>}

        <div className={section === "mind" ? "manage-title" : "caregiver-heading-row"}>
          <div>
            {section === "safety" && <span className="safety-icon"><WorkspaceIcon name="shield" size={44} /></span>}
            {section === "progress" && <span className="perf-icon"><WorkspaceIcon name="brain" size={40}/></span>}
            <h1>{t(heading)}</h1>
            {section === "mind" && <p>{language === "en-IN" ? "Personalize activities for your patient." : t("adminIntro")}</p>}
            {section === "progress" && <p>{t("performanceIntro")}</p>}
            {section === "safety" && <p>{t("safetyIntro")}</p>}

          </div>
          <div className="caregiver-heading-actions">
            {patient && (pickerSlot ? createPortal(picker, pickerSlot) : picker)}
            {section === "progress" && <button disabled={report?.patientId !== patient?._id || report?.failed} className="export-analysis-button" type="button" onClick={exportPatientAnalysisPdf}>{section === "progress" && <WorkspaceIcon name="download"/>}{t("exportAnalysisPdf")}</button>}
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

        {section === "progress" && patient && (
          <section className="patient-overview-card">
            <div className="patient-identity">
              <PatientAvatar className="patient-initial" patientId={patient._id} name={patient.name} photoUpdatedAt={patient.profilePhotoUpdatedAt} />
              <div>
                <h2>{patient.name}</h2>
                <p>{t("patientCode")}: {patient.patientCode || "—"}</p>
                <span className="active-badge">● {t("active")}</span>
              </div>
            </div>
          </section>
        )}

        {section === "mind" && patient && <MindActivityManager key={patient._id} patientId={patient._id} language={language} />}
        {patient && section==="progress" && <CaregiverJourney key={`journey-${patient._id}`} patient={patient} language={language} compact onSafety={onSafety}/>}
        {section === "progress" && patient && (
          report?.patientId !== patient._id ? <p role="status">{t("loading")}</p> :
          report.failed ? <p role="alert">{t("failedToLoadDashboardAnalytics")}</p> :
          <CognitivePerformance key={patient._id} sessions={sessions} language={language}
            range={progressRange} adherence={adherence} />
        )}
        {section === "safety" && patient && <HomeSettings key={patient._id} id={patient._id} language={language} />}
        {section === "safety" && patient && <CaregiverEmergencyAlerts
          onZoneSaved={safeZone => setPatient(current => current?._id === patient._id ? {...current,safeZone} : current)} key={`safety-${patient._id}`} patient={patient} language={language} />}
      </div>
    </main>
  );
}

export default CaregiverDashboard;


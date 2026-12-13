import {detail} from "../recall/words";
import { average, elapsed, mindTypes, outcome } from "../utils/mindSessions";
import { useEffect, useRef, useState } from "react";
import { API_URL } from "../api";
import { socket } from "../socket";
import { getUIText } from "../uiTranslations";
import { activities, localized } from "./mindActivityContent";
import { WorkspaceIcon as Icon } from "./WorkspaceShell";
import "./History.css";

const icons = { all: "list", reminder: "bell", game: "brain", alert: "shield" };

export default function CaregiverHistory({ patientId, sessions, adherence, language }) {
  const t = key => getUIText(language, key);
  const [alerts, setAlerts] = useState(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState("all");
  const [gameFilter, setGameFilter] = useState("");
  const [days, setDays] = useState("7");
  const [expanded, setExpanded] = useState(false);
  const [report, setReport] = useState(null);
  const dialog = useRef(null);

  useEffect(() => {
    let pending;
    async function load() {
      pending?.abort();
      const controller = new AbortController();
      pending = controller;
      try {
        const response = await fetch(API_URL + "/api/wandering/" + patientId + "/alerts", {
          headers: { Authorization: "Bearer " + localStorage.getItem("mindset_ner_token") },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!controller.signal.aborted) {
          setAlerts(data.alerts);
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    load();
    socket.on("wandering:alertCreated", load);
    socket.on("wandering:alertUpdated", load);
    return () => {
      pending?.abort();
      socket.off("wandering:alertCreated", load);
      socket.off("wandering:alertUpdated", load);
    };
  }, [patientId]);

  const names = { all: t("allRecords"), reminder: t("reminders"), game: t("historyGames"), alert: t("historySafety") };
  const titles = { reminder: t("reminder"), game: t("historyGame"), alert: t("historyAlert") };
  const gameName = item => localized(activities[item.gameType], language) || item.gameType;
  const logs = adherence?.logs || [];
  const games = sessions;
  const historyTypes=[...mindTypes,"routineRecall"];
  const now = new Date();
  const monthly = games.filter(item => {
    if (outcome(item)) return false;
    const date = new Date(item.createdAt);
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }).length;
  const stamp = value => new Date(value).toLocaleString(language, {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
  const rows = [
    ...games.map(g => ({
      id: "game" + g.id, type: "game", name: gameName(g), date: g.createdAt, title: gameName(g) + (g.scored ? " – " + t("level") + " " + g.difficulty : ""),
      result: outcome(g) ? t(outcome(g) === 2 ? "perfSkipped" : "perfPartial") : g.scored ? g.score + "%" : elapsed([g]), tone: g.score < 70 ? "amber" : "",
      detail: [detail(g,language), g.durationSeconds != null && g.durationSeconds + "s", g.totalQuestions > 0 && t("correctAnswers") + " " + g.correctAnswers + "/" + (g.answered ?? g.totalQuestions),
        g.hintsUsed != null && t("routineHintsUsed") + " " + g.hintsUsed, g.skippedQuestions != null && t("routineSkippedCount") + " " + g.skippedQuestions].filter(Boolean).join(" · ") || t("score") + " " + g.score + "%",
    })),
    ...logs.map(log => ({
      id: "log" + log._id, type: "reminder", date: log.scheduledFor || log.createdAt,
      title: log.reminderTitle || log.reminderId?.title || t("reminder"),
      result: t(log.status), tone: log.status === "completed" ? "" : "red",
      detail: [log.reminderId?.type, log.reminderId?.recurrence, log.completedAt && stamp(log.completedAt)].filter(Boolean).join(" · ") || stamp(log.createdAt),
    })),
    ...(alerts || []).map(a => ({
      id: "alert" + a._id, type: "alert", date: a.createdAt, title: t("wanderingAlert"),
      result: t(a.status === "active" ? "activeAlert" : a.status), tone: a.status === "resolved" ? "" : "red",
      detail: t("lastKnown") + ": " + a.lastKnownLocation.latitude + ", " + a.lastKnownLocation.longitude + " · " + stamp(a.lastKnownLocation.capturedAt),
    })),
  ].sort((a,b) => new Date(b.date) - new Date(a.date));
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - Number(days));
  const filtered = rows.filter(row => (tab !== "game" || !gameFilter || row.name === gameFilter) && (tab === "all" || tab === row.type) && (days === "0" || new Date(row.date) >= cutoff));
  const rate = adherence?.adherenceRate ?? 0;
  const summaries = [
    ["reminder", "scheduledAlerts", adherence?.total ? rate + "%" : "—", "adherence"],
    ["game", "doneSessions", monthly, "monthNow"],
    ["alert", "wanderHistory", !failed && alerts ? alerts.filter(a => a.status !== "resolved").length : "—", "openAlerts"],
  ];
  const reports = { game: ["gameSummary", "gameReportHelp", "gameReport"], reminder: ["reminderHistory", "logReportHelp", "logReport"] };
  const groups = historyTypes.map(type => [localized(activities[type],language), games.filter(g => g.gameType === type)]);

  return <section className="history-view">
    <nav aria-label={t("history")}>{Object.keys(names).map(key =>
      <button key={key} aria-pressed={tab === key} onClick={() => { setTab(key); setExpanded(false); }}>
        <Icon name={icons[key]} size={28}/>{names[key]}
      </button>)}</nav>
    <div className="history-stats">{summaries.map(([key, subtitle, value, caption]) =>
      <article className={"history-card " + key} key={key}>
        <span className="history-symbol"><Icon name={icons[key]} size={32}/></span>
        <div><h3>{names[key]}</h3>{t(subtitle)}</div>
        <div className="history-value" style={{ "--rate": rate + "%" }}><strong>{value}</strong>{t(caption)}</div>
      </article>)}</div>
    <section className="history-card history-feed">
      <header><Icon name="clock" size={33}/><h2>{t("recentRecords")}</h2>
        <label><Icon name="calendar"/><select aria-label={t("anyDate")} value={days} onChange={e => {setDays(e.target.value); setExpanded(false);}}>
          <option value="7">{t("weekRange")}</option><option value="30">{t("monthRange")}</option><option value="0">{t("anyDate")}</option>
        </select></label>
        {tab === "game" && <select aria-label={t("historyGames")} value={gameFilter} onChange={e => setGameFilter(e.target.value)}>
          <option value="">{t("all")}</option>{historyTypes.map(key=>localized(activities[key],language)).map(name => <option key={name}>{name}</option>)}
        </select>}
      </header>
      {failed && <p role="alert">{t("alertLoadError")}</p>}
      {!filtered.length && (alerts || failed) && <p>{t("emptyRecords")}</p>}
      {(expanded ? filtered : filtered.slice(0,4)).map(row =>
        <details key={row.id} className={row.type}>
          <summary>
            <span className="history-symbol"><Icon name={icons[row.type]} size={30}/></span>
            <span><strong>{titles[row.type]}</strong>{row.title}</span>
            <time><Icon name="calendar" size={18}/>{stamp(row.date)}</time>
            <b className={row.tone}>{row.result}</b>
            <span className="history-detail">{t("openRecord")}</span><span className="history-hide">{t("showLess")}</span>
          </summary>
          <p>{row.detail}</p>
        </details>)}
      {filtered.length > 4 && <button onClick={() => setExpanded(!expanded)}>{t(expanded ? "showLess" : "showAll")}</button>}
    </section>
    <div className="history-reports">{Object.entries(reports).map(([key,[title,help,action]]) =>
      <article className={"history-card " + key} key={key}>
        <div><h2>{t(title)}</h2><p>{t(help)}</p>
          <button onClick={() => {setReport(key); dialog.current.showModal();}}><Icon name={key === "game" ? "chart" : "list"}/>{t(action)}</button>
        </div>
      </article>)}</div>
    <dialog ref={dialog} aria-labelledby="history-report-title">
      {report && <>
        <header><h2 id="history-report-title">{t(reports[report][0])}</h2><button aria-label={t("close")} onClick={() => dialog.current.close()}><Icon name="cross"/></button></header>
        {report === "game" ? <>
          {groups.map(([name,group]) => <p key={name}><strong>{name}</strong><br/>{t("doneSessions")} · {group.filter(g => !outcome(g)).length} · {t("timeSpent")} {elapsed(group)} {group.some(g => g.scored) && <>{t("accuracy")} {average(group)}</>}</p>)}
          {!games.length && <p>{t("noHistory")}</p>}
        </> : <>
          {adherence && <p>{t("completed")} · {adherence.completed} / {adherence.total} — {t("missed")} · {adherence.missed}</p>}
          {rows.filter(row => row.type === "reminder").map(row => <p key={row.id}><strong>{row.title} — {row.result}</strong><br/>{stamp(row.date)}</p>)}
          {!logs.length && <p>{t("noReminderHistory")}</p>}
        </>}
      </>}
    </dialog>
  </section>;
}

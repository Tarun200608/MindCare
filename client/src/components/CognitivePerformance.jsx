import {detail} from "../recall/words";
import { useState, Fragment } from "react";
import { AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { getUIText } from "../uiTranslations";
import { elapsed, mindTypes, outcome } from "../utils/mindSessions";
import { activities, localized } from "./mindActivityContent";
import { WorkspaceIcon as Icon } from "./WorkspaceShell";
import "./Performance.css";

import { inPeriod } from "../utils/performancePeriod";

function Heading({ icon, title, subtitle, children }) {
  return <header><span className="perf-icon"><Icon name={icon} size={28}/></span>
    <div><h2>{title}</h2><p>{subtitle}</p></div>{children}</header>;
}

const symbols = { basket:"\u{1F9FA}", kitchen:"🍲", objects:"🔑", familyFamiliarity:"👪", music:"🎵", memoryLane:"📷" };
const colors = ["#17a457","#ffda46","#ff8280"];

export default function CognitivePerformance({ sessions, language, range, adherence, risk, statusLabel }) {
  const t = key => getUIText(language,key);
  const [all,setAll] = useState(false);
  const [open,setOpen] = useState(null);
  const [filter,setFilter]=useState("");
  const records = sessions.filter(item => (!filter||item.gameType===filter) && inPeriod(item.createdAt,range));
  const completed = records.filter(item => outcome(item) === 0);
  const counts = [0,1,2].map(code => records.filter(item => outcome(item) === code).length);
  const percent = n => records.length ? n * 100 / records.length : 0;
  const labels = [t("completed"),t("perfPartial"),t("perfSkipped")];
  const byDay = new Map();
  const byGame = new Map(mindTypes.map(key => [key,[]]));
  for (const item of records) {
    const date = new Date(item.createdAt).setHours(0,0,0,0);
    if (!byDay.has(date)) byDay.set(date,[]);
    byDay.get(date).push(item);
    byGame.get(item.gameType).push(item);
  }
  const chart = [...byDay].sort(([a],[b]) => a-b).map(([date,items]) => ({date,count:items.length}));
  const gameName = type => localized(activities[type],language) || type;
  const metrics = [
    ["clock","timeSpent",elapsed(records)],
    ["layers","perfCompleted",completed.length],
    ["calendar","reminderAdherence",adherence?.total ? adherence.adherenceRate + "%" : "—"],
    ["shield","familyRisk",risk?.sufficientData ? statusLabel(risk.riskLevel) : "—"],
  ];
  return <section className="perf-view">
    <div className="perf-metrics">{metrics.map(([icon,key,value],index) =>
      <article key={key}><span className="perf-icon"><Icon name={icon} size={35}/></span>
        <div>{t(key)}<strong className={index === 3 ? "risk-value " + risk?.riskLevel?.toLowerCase() : ""}>{value}</strong></div>

      </article>)}</div>
    <div className="perf-graphs">
      <article>
        <Heading icon="chart" title={t("sessionTrend")} subtitle={t("dailySessions")}>

        </Heading>
        {chart.length ? <ResponsiveContainer width="100%" height={190}>
          <AreaChart data={chart} margin={{top:12,right:22,bottom:0,left:0}}>
            <defs><linearGradient id="perf-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#18af5b" stopOpacity=".24"/><stop offset="1" stopColor="#18af5b" stopOpacity=".03"/></linearGradient></defs>
            <CartesianGrid stroke="#e1ede9" strokeDasharray="3 2"/>
            <XAxis dataKey="date" tickFormatter={date => new Date(date).toLocaleDateString(language,{month:"short",day:"numeric"})} tickLine={false} minTickGap={12}/>
            <YAxis width={48} allowDecimals={false} tickLine={false}/>
            <Tooltip labelFormatter={date => new Date(date).toLocaleDateString(language)} formatter={value => [value,t("perfSessions")]}/>
            <Area dataKey="count" type="monotone" stroke="#009842" strokeWidth={3} fill="url(#perf-fill)" dot={{r:3.5,fill:"white",strokeWidth:2}}/>
          </AreaChart>
        </ResponsiveContainer> : <p>{t("noProgress")}</p>}
      </article>
      <article>
        <Heading icon="brain" title={t("perfGames")} subtitle={t("sessionShare")}/>
        <div className="perf-bars">{[...byGame].map(([type,items]) =>
          <div key={type}><span aria-hidden="true">{symbols[type] || "🧩"}</span><strong>{gameName(type)}</strong>
            <span className="perf-track"><i style={{width:percent(items.length) + "%"}}/></span>
            <strong>{items.length}</strong></div>)}</div>
      </article>
    </div>
    <div className="perf-bottom">
      <article>
        <Heading icon="chart" title={t("gameSummary")} subtitle={t("perfSummary")}/>
        <div className="perf-summary">
          <div className="perf-ring" style={{background:records.length ? "conic-gradient(#17a457 "+percent(counts[0])+"%,#ffda46 0 "+percent(counts[0]+counts[1])+"%,#ff8280 0)" : "#e3eeeb"}}>
            <div><strong>{records.length}</strong>{t("perfSessions")}</div>
          </div>
          <div>{labels.map((label,i) => <p key={label}><i style={{background:colors[i]}}/>{label}<strong>{counts[i]} ({Math.round(percent(counts[i]))}%)</strong></p>)}</div>
        </div>
      </article>
      <article>
        <Heading icon="layers" title={t("perfRecent")} subtitle={t("perfRecentHelp")}>
          <select aria-label={t("activity")} value={filter} onChange={e=>setFilter(e.target.value)}>
            <option value="">{t("adminAll")}</option>
            {mindTypes.map(type=><option key={type} value={type}>{gameName(type)}</option>)}
          </select>
          {records.length > 3 && <button onClick={() => setAll(!all)} aria-expanded={all}>{t(all ? "showLess" : "viewAllSessions")} →</button>}
        </Heading>
        <div className="perf-table">
          <table><thead><tr>{["activity","level","perfDate","perfDuration","perfResult","perfAction"].map(key => <th key={key}>{t(key)}</th>)}</tr></thead>
            <tbody>{(all ? records : records.slice(0,3)).map(row =>
              <Fragment key={row._id}><tr>
                <td><span aria-hidden="true">{symbols[row.gameType] || "🧩"}</span> {gameName(row.gameType)}</td>
                <td><b>{row.difficulty ? t("level")+" "+row.difficulty : "—"}</b></td>
                <td><Icon name="calendar" size={16}/> {new Date(row.createdAt).toLocaleString(language,{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})}</td>
                <td><Icon name="clock" size={16}/> {row.durationSeconds == null ? "—" : row.durationSeconds+"s"}</td>
                <td><b className={row.score < 70 || outcome(row) ? "warning" : ""}>{outcome(row) ? labels[outcome(row)] : row.scored ? row.score+"%" : t("completed")}</b></td>
                <td><button aria-expanded={open === row._id} onClick={() => setOpen(open === row._id ? null : row._id)}>{t(open === row._id ? "showLess" : "openRecord")}</button></td>
              </tr>
              {open === row._id && <tr><td colSpan={6}>{row.topic&&<p>{detail(row,language)} · {t("perfSkipped")} {row.skippedQuestions}</p>}{row.scored ? <>{t("accuracy")} {row.accuracy}% · {t("correctAnswers")} {row.correctAnswers ?? "—"}/{row.answered ?? row.totalQuestions ?? "—"} · {t("routineHintsUsed")} {row.hintsUsed ?? "—"} · {t("perfSkipped")} {row.skippedQuestions ?? "—"}</> : <>{gameName(row.gameType)} · {t("timeSpent")} {elapsed([row])}</>}</td></tr>}
              </Fragment>)}</tbody>
          </table>
        </div>
        {!records.length && <p>{t("emptyRecords")}</p>}
      </article>
    </div>
  </section>;
}

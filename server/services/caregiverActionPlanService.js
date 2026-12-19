const GameSession = require("../models/GameSession");
const MoodEntry = require("../models/MoodEntry");
const ReminderLog = require("../models/ReminderLog");
const WanderingAlert = require("../models/WanderingAlert");
const Engagement = require("../models/MindActivityEngagement");
const { getCognitiveRisk } = require("./cognitiveRiskService");


const needsMoodSupport = mood => ["sad", "worried"].includes(mood);
const reminderPriority = rate => rate < 50 ? "high" : rate < 80 ? "medium" : "low";
const completionRate = rows => Math.round(100 * rows.filter(r => r.status === "completed").length / rows.length);
const priorityRank = { high: 0, medium: 1, low: 2 };

async function buildCaregiverActionPlan(patientId) {
  const [risk, engagement, moods, recentSessions, logs, activeAlerts] = await Promise.all([
    getCognitiveRisk(patientId, true), Engagement.findOne({ patientId }).sort({ createdAt: -1 }).lean(),
    MoodEntry.find({ patientId }).sort({ createdAt: -1 }).limit(3).lean(),
    GameSession.find({ patientId, completed: true, gameType: "familyFamiliarity" }).sort({ createdAt: -1 }).limit(1).lean(),
    ReminderLog.find({ patientId }).sort({ scheduledFor: -1 }).limit(30).lean(),
    WanderingAlert.find({ patientId, status: { $in: ["active", "acknowledged"] } }).sort({ createdAt: -1 }).lean(),
  ]);
  const actions = [];
  const add = (action) => actions.push(action);
  const declining = risk.activityTrends.filter((trend) => trend.status === "Declining");
  for (const trend of declining) {
    add({ actionKey: `cognitive-declining-${trend.gameType}-${trend.previousAccuracy}-${trend.recentAccuracy}`, actionType: "cognitive_activity", priority: risk.riskLevel === "High" ? "high" : "medium", recommendation: `Encourage ${trend.name} activity`, recommendationCode: "actionEncourageActivity", recommendationParams: { activityCode: trend.gameType }, reason: `${trend.name} accuracy declined from ${trend.previousAccuracy}% to ${trend.recentAccuracy}% across comparable recent sessions.`, reasonCode: "actionDecliningAccuracy", reasonParams: { activityCode: trend.gameType, previousScore: trend.previousAccuracy, recentScore: trend.recentAccuracy } });
  }
  const latestMood = moods[0];
  if (latestMood && needsMoodSupport(latestMood.mood)) {
    const changed = moods[1] && moods[1].mood !== latestMood.mood;
    add({ actionKey: `mood-follow-up-${latestMood._id}`, actionType: "mood_follow_up", priority: latestMood.mood === "worried" ? "medium" : "low", recommendation: "Review recent mood changes", recommendationCode: "actionReviewMoodChanges", recommendationParams: {}, reason: changed ? `The latest mood is ${latestMood.label}, which changed from the previous check-in.` : `The latest mood check-in is ${latestMood.label}; a supportive follow-up may be helpful.`, reasonCode: changed ? "actionMoodChanged" : "actionMoodSupport", reasonParams: { moodCode: latestMood.mood } });
  }
  const lastSessionAt = [recentSessions[0]?.createdAt, engagement?.createdAt].filter(Boolean).sort((a, b) => b - a)[0];
  if (!lastSessionAt || Date.now() - new Date(lastSessionAt).getTime() > week) {
    add({ actionKey: `activity-frequency-${lastSessionAt ? new Date(lastSessionAt).toISOString() : "none"}`, actionType: "monitoring", priority: "low", recommendation: "Encourage regular cognitive activity", recommendationCode: "actionEncourageRegularCognitive", recommendationParams: {}, reason: lastSessionAt ? "No completed cognitive activity has been recorded in the past 7 days." : "No completed cognitive activity has been recorded yet.", reasonCode: lastSessionAt ? "actionNoRecentActivity" : "actionNoActivityYet", reasonParams: {} });
  }
  if (logs.length) {
    const adherence = completionRate(logs);
    if (adherence < 80) add({ actionKey: `reminder-adherence-${logs[0]._id}-${adherence}`, actionType: "reminder_follow_up", priority: reminderPriority(adherence), recommendation: "Check reminder adherence", recommendationCode: "actionCheckReminderAdherence", recommendationParams: {}, reason: `Reminder completion is ${adherence}% across the latest ${logs.length} recorded reminders.`, reasonCode: "actionReminderAdherence", reasonParams: { rate: adherence, count: logs.length } });
  }
  for (const alert of activeAlerts) add({ actionKey: `safety-${alert._id}`, actionType: "safety_follow_up", priority: "high", recommendation: "Follow up on active safety alert", recommendationCode: "actionFollowUpSafety", recommendationParams: {}, reason: `A wandering safety alert is ${alert.status} and requires caregiver attention.`, reasonCode: "actionSafetyAttention", reasonParams: { status: alert.status } });
  actions.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
  const status = actions.some((action) => action.priority === "high") ? "Needs Attention" : actions.length ? "Monitor" : "Stable";
  return { status, summary: actions.length ? "Recommended actions are based on current patient activity, trend, mood, reminder, and safety data." : "Patient is currently stable. Continue regular cognitive activities and monitoring.", summaryCode: actions.length ? "carePlanSummaryActions" : "carePlanSummaryStable", summaryParams: {}, actions, risk };
}

module.exports = { buildCaregiverActionPlan };

// Daily view of the caregiver action plan. Return only aggregate evidence and
// translation keys. Never trust a recommendation or a score supplied by the UI.
const Task = require("../models/CarePlanTask");
const Completion = require("../models/DailyCarePlanCompletion");
const { availableActivities } = require("./dailyCarePlanService");
const { compareSessions } = require("./cognitiveRiskService");
const week = 7 * 86400000;
const dateOf = row => new Date(row.createdAt).getTime();
const passive = { rememberTogether: "familyFamiliarity", music: "music", memoryLane: "memoryLane" };
const groupOf = row => [row.gameType, row.mode || row.activityMode || "", row.difficulty].join("-");
const scored = row => row.completed && Number.isFinite(row.accuracy) && row.difficulty > 0 &&
  (!row.totalQuestions || (row.skippedQuestions || 0) < row.totalQuestions) &&
  !passive[row.mode] && !["music","memoryLane"].includes(row.gameType);

function dailyInsights({ sessions, available, moods, logs, tasks, marks, date, now = Date.now() }) {
  const cards = new Map();
  const add = (id, reason, priority, evidence) => {
    const card = { id, reason, priority, ...evidence };
    card.version = require("node:crypto").createHash("sha256").update(JSON.stringify(card)).digest("hex");
    cards.set(id, { ...card, date, status:"suggested" });
  };
  const records = sessions.filter(r => dateOf(r) <= now).sort((a,b) => dateOf(b)-dateOf(a));
  const results = records.filter(scored);
  const groups = new Map();
  for (const row of results) {
    const key = groupOf(row);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  if (results.length >= 6) for (const [group, rows] of groups) {
    const latest = rows[0];
    const activity = latest.gameType;
    if (rows.length < 4 || now-dateOf(latest) > week || cards.has("performance-"+activity)) continue;
    const trend = compareSessions(rows, activity, activity);
    const half = trend.dataPoints / 2;
    const difficult = rows.slice(0,half).every(r => r.accuracy < 50);
    const reason = difficult && trend.status !== "Improving" ? "difficulty" : trend.status;
    const priority = reason === "Declining" || reason === "difficulty" ? "medium" : "low";
    add("performance-"+activity, reason, priority, {
      activity, group, level: latest.difficulty, count: trend.dataPoints,
      previous: trend.previousAccuracy, recent: trend.recentAccuracy, change: trend.accuracyChange,
      start: rows[trend.dataPoints-1].createdAt, split: rows[half-1].createdAt, latest: latest.createdAt,
      practice: available.includes(activity) ? activity : available[0],
    });
  }

  const visits = records.filter(r => (r.completed && (!r.totalQuestions || (r.skippedQuestions || 0) < r.totalQuestions)) || passive[r.mode]);
  const recent = visits.filter(r => now-dateOf(r) <= week);
  const before = visits.filter(r => now-dateOf(r) > week && now-dateOf(r) <= 2*week);
  const typeOf = r => passive[r.mode] || r.gameType;
  const unused = available.find(type => !recent.some(r => typeOf(r) === type));
  const practiced = available.find(type => recent.some(r => typeOf(r) === type) && !cards.has("performance-"+type));
  const practice = practiced || unused || available[0];
  if (visits.length && practice) {
    const evidence = { recent:recent.length, previous:before.length, latest:visits[0].createdAt, practice };
    if (!recent.length) add("participation","inactive","medium",evidence);
    else if (before.length > recent.length) add("participation","reduced","medium",evidence);
    else if (recent.length >= 2 && (practiced || !cards.size)) add("participation","active","low",evidence);
    if (unused && recent.length >= 2 && !cards.has("performance-"+unused) &&
        (!cards.has("participation") || unused !== practice))
      add("variety","unused","low",{ practice:unused, latest:recent[0].createdAt, count:recent.length });
  }

  const mood = moods[0];
  if (mood && now-dateOf(mood) <= week) {
    const changed = moods[1] && mood.mood !== moods[1].mood;
    const support = needsMoodSupport(mood.mood);
    if (support || changed) add("mood", support ? "support" : "changed", support ? "medium" : "low",
      { mood:mood.mood, priorMood:changed ? moods[1].mood : undefined, latest:mood.createdAt,
        start:changed ? moods[1].createdAt : undefined });
  }
  if (logs.length >= 2 && now-new Date(logs[0].scheduledFor) <= week) {
    const half = Math.floor(logs.length/2);
    const rate = completionRate(logs);
    const missed = logs.filter(r => r.status === "missed").length;
    const previous = completionRate(logs.slice(half,half*2)), current = completionRate(logs.slice(0,half));
    const improving = half >= 2 && current > previous;
    if (missed >= 2 || rate<80 || improving) {
      add("reminders", improving ? "better" : "missed", reminderPriority(rate),
        { count:logs.length, missed, rate, latest:logs[0].scheduledFor,
          start:logs.at(-1).scheduledFor, ...(improving ? {previous, recent:current, half} : {}) });
    }
  }

  // Today's decision survives changes to the live evidence. Previous assignments
  // stay available for follow-up without suppressing today's suggestions.
  for (const task of tasks) {
    const saved = task.insight;
    if (!saved || (task.dismissed && task.date !== date)) continue;
    const mark = marks.find(m => m.date === task.date && m.itemKey === task.key);
    const follow = saved.group && results.find(r => groupOf(r) === saved.group && dateOf(r)>+new Date(task.createdAt));
    const status = task.dismissed ? "dismissed" : mark ? "completed" : "added";
    cards.set(task.date === date ? saved.id : task.date+task.key, {
      ...saved, date:task.date, status, title:task.title, time:task.time, instructions: task.instructions,
      completedAt:mark?.completedAt,
      follow:follow ? {accuracy:follow.accuracy, at:follow.createdAt} : undefined,
    });
  }
  return [...cards.values()].sort((a,b) => b.date.localeCompare(a.date) ||
    Number(a.status==="dismissed")-Number(b.status==="dismissed") ||
    priorityRank[a.priority]-priorityRank[b.priority] || Number(!!b.group)-Number(!!a.group) || new Date(b.latest)-new Date(a.latest));
}

async function getDailyInsights(patientId, date) {
  const patient = await require("../models/Patient").findById(patientId).select("disabledRecall basket").lean();
  if (!patient) return null;
  const filter = {patientId};
  const dates = { $gte:new Date(Date.parse(date)-6*86400000).toISOString().slice(0,10), $lte:date };
  const fields = "gameType difficulty completed accuracy totalQuestions skippedQuestions createdAt";
  const [games, visits, custom, kinds, family, moods, logs, tasks, marks] = await Promise.all([
    GameSession.find({patientId,completed:true}).select(fields+" activityMode").sort({createdAt:-1}).limit(500).lean(),
    Engagement.find(filter).select(fields+" mode").sort({createdAt:-1}).limit(500).lean(),
    require("../models/RecallItem").find(filter).select("kind").lean(),
    require("../models/MindActivityContent").distinct("kind",{patientId,hidden:false}),
    require("../models/FamiliarPerson").exists({patientId,isActive:true}),
    MoodEntry.find(filter).sort({createdAt:-1}).limit(2).lean(),
    ReminderLog.find(filter).sort({scheduledFor:-1}).limit(30).lean(),
    Task.find({patientId,date:dates,insight:{$exists:true}}).lean(),
    Completion.find({patientId,date:dates}).lean(),
  ]);
  const available = availableActivities(patient, custom, kinds, family);
  return dailyInsights({ sessions:[...games,...visits], available, moods, logs, tasks, marks, date });
}
module.exports.getDailyInsights = getDailyInsights;
module.exports.dailyInsights = dailyInsights;

module.exports.today = function today(timeZone="Asia/Kolkata") {
  if (typeof timeZone !== "string") return null;
  try { return new Intl.DateTimeFormat("en-CA",{timeZone}).format(new Date()); }
  catch { return null; }
};

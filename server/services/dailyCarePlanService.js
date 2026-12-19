const CarePlanTask = require("../models/CarePlanTask");
const GameSession = require("../models/GameSession");
const MoodEntry = require("../models/MoodEntry");
const Reminder = require("../models/Reminder");
const ReminderLog = require("../models/ReminderLog");
const DailyCarePlanCompletion = require("../models/DailyCarePlanCompletion");
const Engagement = require("../models/MindActivityEngagement");
const Content = require("../models/MindActivityContent");
const FamiliarPerson = require("../models/FamiliarPerson");
const isScheduledToday = (reminder, now, dateKey) => {
  if (!reminder.active) return false;
  if (reminder.recurrence === "daily") return true;
  if (reminder.recurrence === "weekly") return !reminder.daysOfWeek?.length || reminder.daysOfWeek.includes(now.getDay());
  return reminder.scheduledDate && dateKey(new Date(reminder.scheduledDate)) === dateKey(now);
};

async function getDailyCarePlan(patientId, requestedDate, timeZone = "Asia/Kolkata") {
  // Use the same calendar as the date selected by the client, even on UTC hosts.
  const calendar = new Intl.DateTimeFormat("en-CA", { timeZone });
  const dateKey = value => calendar.format(value);
  const date = requestedDate ? new Date(`${requestedDate}T12:00:00`) : new Date();
  if (Number.isNaN(date.getTime())) throw new Error("Invalid care plan date");
  const planDate = requestedDate || dateKey(date);
  const [patient, customRecall, engagements, kinds, family, reminders, moods, logs, sessions, changes, completions] = await Promise.all([
    require("../models/Patient").findById(patientId).select("disabledRecall basket").lean(),
    require("../models/RecallItem").find({patientId}).select("kind").lean(),
    Engagement.find({ patientId }).select("mode createdAt endedAt gameType completed").sort({ createdAt: -1 }).limit(100).lean(),
    Content.distinct("kind", { patientId, hidden: false }),
    FamiliarPerson.exists({ patientId, isActive: true }),
    Reminder.find({ patientId, active: true }).lean(),
    MoodEntry.find({ patientId }).sort({ createdAt: -1 }).limit(20).lean(),
    ReminderLog.find({ patientId }).sort({ scheduledFor: -1 }).limit(100).lean(),
    GameSession.find({ patientId, completed: true, gameType: "familyFamiliarity" }).sort({ createdAt: -1 }).limit(100).lean(),
    CarePlanTask.find({patientId,date:planDate}).sort({createdAt:1}).lean(),
    DailyCarePlanCompletion.find({ patientId, date: planDate }).lean(),
  ]);
  const completionKeys = new Set(completions.map((completion) => completion.itemKey));
  const todayMoods = moods.filter((entry) => dateKey(new Date(entry.createdAt)) === planDate);
  const available = availableActivities(patient, customRecall, kinds, family);
  const day = Math.floor(Date.parse(planDate) / 86400000);
  const type = available.length ? available[((day % available.length) + available.length) % available.length] : null;
  const today = item => dateKey(new Date(item.endedAt || item.createdAt)) === planDate;
  const activityDone = completionKeys.has(`activity-${type}`) ||
    (type === "familyFamiliarity" && sessions.some(today)) ||
    engagements.some(entry => today(entry) && (entry.gameType ? entry.completed && entry.gameType===type : entry.mode === (type === "familyFamiliarity" ? "rememberTogether" : type)));
  const items = type ? [{ key: `activity-${type}`, type: "activity", title: type, completed: activityDone, canComplete: true }] : [];
  items.push({ key: "mood-check", type: "mood", title: "Mood Check", detail: todayMoods.length ? "Today's mood check is complete." : "Complete today's mood check.", completed: todayMoods.length > 0, canComplete: false });
  for (const reminder of reminders.filter((reminder) => isScheduledToday(reminder, date, dateKey))) {
    const completed = logs.some((log) => String(log.reminderId) === String(reminder._id) && log.status === "completed" && dateKey(new Date(log.scheduledFor)) === planDate);
    items.push({ key: `reminder-${reminder._id}`, type: "reminder", reminderType: reminder.type, title: reminder.title, detail: `${reminder.scheduledTime} reminder`, completed, canComplete: false, scheduledTime: reminder.scheduledTime });
  }
  for (const {key,title,instructions,time,dismissed} of changes) {
    if (dismissed) continue;
    if (key.startsWith("custom-")) {
      items.push({key,type:"custom",title,instructions,scheduledTime:time,
        canComplete:true,completed:completionKeys.has(key)});
    } else {
      const item = items.find(entry => entry.key === key);
      if (!item) continue;
      item.instructions = instructions;
      if (item.type !== "reminder") item.scheduledTime = time;
    }
  }
  const completed = items.filter((item) => item.completed).length;
  return { date: planDate, focus: type || "mood", items, progress: { completed, total: items.length } };
}

function availableActivities(patient, customRecall, kinds, family) {
  const available = [];
  if (family) available.push("familyFamiliarity");
  if (kinds.includes("music")) available.push("music");
  if (kinds.includes("memory")) available.push("memoryLane");
  const enabled = id => !patient?.disabledRecall?.includes(String(id));
  for (const [kind,count] of [["kitchen",8],["objects",24]]) {
    if (Array.from({length:count},(_,i)=>kind+i).some(enabled) || customRecall.some(x=>x.kind===kind && enabled(x._id))) available.push(kind);
  }
  if(patient?.basket?.enabled!==false)available.push("basket");
  return available;
}

module.exports = { getDailyCarePlan, availableActivities };

const Reminder = require("../models/Reminder");
const { recordMissed } = require("./missedReminder");

const CHECK_INTERVAL = 60 * 1000; // check every 1 minute

const getScheduledDate = (reminder, now) => {
  const [hours, minutes] = reminder.scheduledTime.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return null;
  }

  const scheduled = new Date(now);

  scheduled.setHours(hours, minutes, 0, 0);

  if (reminder.recurrence === "once") {
    if (!reminder.scheduledDate) {
      return null;
    }

    const reminderDate = new Date(reminder.scheduledDate);

    scheduled.setFullYear(
      reminderDate.getFullYear(),
      reminderDate.getMonth(),
      reminderDate.getDate(),
    );

    return scheduled;
  }

  if (reminder.recurrence === "daily") {
    return scheduled;
  }

  if (reminder.recurrence === "weekly") {
    if (
      reminder.daysOfWeek?.length > 0 &&
      !reminder.daysOfWeek.includes(now.getDay())
    ) {
      return null;
    }

    return scheduled;
  }

  return null;
};

// Medication alarms use local calendar days. Resolve them in the configured
// zone so a UTC server and an offline phone identify the same occurrence.
function zonedDay(date, timeZone) {
  return new Intl.DateTimeFormat("sv-SE",{timeZone}).format(date);
}

function medicationInstant(day, time, timeZone) {
  const target = Date.parse(day+"T"+time+":00Z");
  if (!Number.isFinite(target)) return null;
  const format = new Intl.DateTimeFormat("sv-SE",{
    timeZone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"
  });
  let at=target;
  for(let i=0;i<3;i++) {
    const parts=Object.fromEntries(format.formatToParts(at).map(({type,value})=>[type,value]));
    const wall=Date.UTC(+parts.year,parts.month-1,+parts.day,+parts.hour,+parts.minute);
    if(wall===target) return new Date(at);
    at+=target-wall;
  }
  return null; // Nonexistent local time on a daylight saving transition.
}

function medicationDue(reminder, now) {
  const {scheduledTime, timeZone, recurrence, scheduledDate, daysOfWeek}=reminder;
  if(recurrence==="once") return scheduledDate ?
    medicationInstant(new Date(scheduledDate).toISOString().slice(0,10),scheduledTime,timeZone) : null;
  const today=zonedDay(now,timeZone);
  const scheduled=day=>recurrence==="weekly" && !daysOfWeek.includes(new Date(day).getUTCDay())
    ? null : medicationInstant(day,scheduledTime,timeZone);
  const current=scheduled(today);
  if(!current || current>now) {
    const yesterday=new Date(Date.parse(today)-86400000).toISOString().slice(0,10);
    const previous=scheduled(yesterday);
    if(previous && now-previous<=3600000) return previous;
  }
  return current;
}

function dueOccurrence(reminder, now) {
  if (reminder.caregiverConfigured && reminder.timeZone) return medicationDue(reminder,now);
  if (!reminder.scheduledTime) return null;
  const today = getScheduledDate(reminder, now);
  // A late-night reminder can finish its response window after midnight.
  if (reminder.recurrence !== "once" && (!today || today > now)) {
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const previous = getScheduledDate(reminder, yesterday);
    if (previous && now - previous <= 3600000) return previous;
  }
  return today;
}

const checkMissedReminders = async (io) => {
  try {
    const now = new Date();

    const reminders = await Reminder.find({
      active: true,
    });

    for (const reminder of reminders) {
      const scheduledFor = dueOccurrence(reminder, now);
      const result = await recordMissed(reminder, scheduledFor, now);
      if (!result?.created) continue;
      const { log } = result;

      // Notify only the patient and caregivers already authorized for this
      // patient room, so an open caregiver dashboard refreshes immediately.
      if (io) {
        io.to(`patient:${reminder.patientId}`).emit("reminder:updated", {
          patientId: String(reminder.patientId),
          action: "missed",
          reminderId: String(reminder._id),
          log,
        });
      }

      console.log(
        `Missed reminder recorded: ${reminder.title} (${scheduledFor.toISOString()})`,
      );
    }
  } catch (error) {
    console.error("Reminder scheduler error:", error.message);
  }
};

const startReminderScheduler = (io) => {
  console.log("Reminder scheduler started");

  checkMissedReminders(io);

  setInterval(() => checkMissedReminders(io), CHECK_INTERVAL);
};

module.exports = {
  dueOccurrence, medicationInstant, zonedDay,
  startReminderScheduler,
  checkMissedReminders,
};

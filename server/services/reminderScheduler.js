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

function dueOccurrence(reminder, now) {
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
  dueOccurrence,
  startReminderScheduler,
  checkMissedReminders,
};

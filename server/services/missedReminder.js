const ReminderLog = require("../models/ReminderLog");
const Patient = require("../models/Patient");
const User = require("../models/User");
const Connection = require("../models/CaregiverPatientConnection");
const { createMailer, caregiverRecipients } = require("./wanderingEmail");

const wait = ms => new Promise(resolve => setTimeout(resolve, ms).unref());

async function emailMissedReminder(log, mailer = createMailer(), pause = wait) {
  if (!mailer) {
    console.warn("Missed reminder email unavailable. Check mail configuration.");
    return;
  }
  const { patientId } = log;
  const recipients = await caregiverRecipients(patientId);
  if (!recipients.size) return;
  const patient = await Patient.findById(patientId).select("name").lean();
  if (!patient) return;
  const text = [
    "MindCare did not receive a completion for " + patient.name.replace(/[\r\n]+/g, " ") +
      "’s reminder scheduled for " + log.scheduledFor.toUTCString() + " within five minutes.",
    "This does not necessarily mean the task was missed.",
    "Open MindCare and check Reminders for the latest status. Please check in with the patient if needed.",
  ].join("\n\n");

  const results = await Promise.allSettled([...recipients].map(async ([address, caregiverId]) => {
    for (const delay of [0, 5000, 30000]) {
      if (delay) await pause(delay);
      if (!await ReminderLog.exists({ _id: log._id, status: "missed" }) ||
          !await Connection.exists({ patientId, caregiverId, status: "accepted" }) ||
          !await User.exists({ _id: caregiverId, role: "caregiver", email: address })) return;
      try {
        await mailer.sendMail({ to: { address }, subject: "MindCare missed reminder", text });
        return;
      } catch (error) {
        if (error.permanent || error.responseCode >= 500 || error.code === "EAUTH" || delay === 30000) throw error;
      }
    }
  }));
  const failed = results.filter(result => result.status === "rejected").length;
  if (failed) console.error("Missed reminder email failed for %d caregiver(s).", failed);
}

async function recordMissed(reminder, scheduledFor, now, notify = emailMissedReminder) {
  if (!reminder.active || !Number.isFinite(scheduledFor?.getTime()) ||
      scheduledFor < reminder.createdAt || now - scheduledFor < 5 * 60000) return null;
  const key = { reminderId: reminder._id, scheduledFor };
  const existing = await ReminderLog.findOne(key);
  if (existing) return { log: existing, created: false };

  let log;
  try {
    // The unique occurrence index decides which concurrent writer sends the alert.
    log = await ReminderLog.create({
      ...key, timeZone:reminder.timeZone, reminderType: reminder.type, caregiverConfigured: !!reminder.caregiverConfigured,
      patientId: reminder.patientId, reminderTitle: reminder.title,
      scheduledTime: reminder.scheduledTime, status: "missed", completedAt: null,
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    return { log: await ReminderLog.findOne(key), created: false };
  }
  // Keep older history backfills silent.
  if (now - scheduledFor <= 3600000) {
    void notify(log).catch(() => console.error("Missed reminder email could not be prepared."));
  }
  return { log, created: true };
}

module.exports = { recordMissed, emailMissedReminder };

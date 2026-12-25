const { recordMissed } = require("../services/missedReminder");
const { dueOccurrence, medicationInstant, zonedDay } = require("../services/reminderScheduler");
const express = require("express");
const Reminder = require("../models/Reminder");
const ReminderLog = require("../models/ReminderLog");
const { protect, authorizePatient } = require("../middleware/authMiddleware");
const router = express.Router();
const multer = require("multer");
const receiveAttachments = multer({
  storage: multer.memoryStorage(),
  limits: {fileSize: 5 * 1024 * 1024, files: 2, fields: 1, fieldSize: 65536},
}).fields([{name:"voice",maxCount:1},{name:"image",maxCount:1}]);

function imageFormat(bytes) {
  const header = bytes.subarray(0,12).toString("hex");
  if (header.startsWith("89504e470d0a1a0a")) return "image/png";
  if (header.startsWith("ffd8ff")) return "image/jpeg";
  if (/^52494646.{8}57454250$/.test(header)) return "image/webp";
}

const voiceFormat = require("../services/voiceFormat");

function parseReminder(req,res,next) {
  if (!req.is("multipart/form-data")) return next();
  receiveAttachments(req,res,error=>{
    if(error) return res.status(400).json({message:"Choose one image and one recording at most, up to 5 MB each."});
    try {
      req.body=JSON.parse(req.body.details);
      if (!req.body || typeof req.body.patientId!=="string") throw Error();
    } catch { return res.sendStatus(400); }
    const image = req.files.image?.[0];
    const voice = req.files.voice?.[0];
    if (!image && !voice) return res.sendStatus(400);
    if (image && !imageFormat(image.buffer))
      return res.status(400).json({message:"Choose a JPEG, PNG or WebP image."});
    if(voice && !voiceFormat(voice.buffer))
      return res.status(400).json({message:"Choose an MP3, WAV, M4A, WebM or Ogg recording."});
    next();
  });
}

function reminderFields(req) {
  const fields={};
  for(const key of ["title","description","type","scheduledTime","scheduledDate","recurrence","daysOfWeek","active"])
    if(Object.hasOwn(req.body,key)) fields[key]=req.body[key];
  const image = req.files?.image?.[0]?.buffer;
  const voice = req.files?.voice?.[0]?.buffer;
  if (image) Object.assign(fields,{hasImage:true,image,imageType:imageFormat(image)});
  else if (req.body.removeImage === true)
    Object.assign(fields,{hasImage:false,image:null,imageType:null});
  if(voice) Object.assign(fields,{hasVoice:true,voice,voiceType:voiceFormat(voice)});
  else if(req.body.removeVoice===true)
    Object.assign(fields,{hasVoice:false,voice:null,voiceType:null});
  // Only a verified caregiver submitting the actual medicine details can confirm a schedule.
  fields.caregiverConfigured = req.authorizedRole === "caregiver" &&
    fields.type === "medicine" && typeof fields.title === "string" && !!fields.title.trim() &&
    typeof fields.description === "string" && !!fields.description.trim() &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(fields.scheduledTime) &&
    (fields.recurrence === "daily" ||
      (fields.recurrence === "once" && !!fields.scheduledDate) ||
      (fields.recurrence === "weekly" && Array.isArray(fields.daysOfWeek) &&
        fields.daysOfWeek.length > 0 && fields.daysOfWeek.every(d => Number.isInteger(d) && d >= 0 && d <= 6)));
  fields.timeZone = null;
  if (fields.caregiverConfigured && typeof req.body.timeZone==="string") {
    try {
      fields.timeZone=new Intl.DateTimeFormat("en",{timeZone:req.body.timeZone}).resolvedOptions().timeZone;
    } catch { fields.caregiverConfigured=false; }
  }
  return fields;
}

const getScheduledFor = (reminder, now = new Date()) => {
  const [hours, minutes] = reminder.scheduledTime.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return null;
  }

  const scheduledFor = new Date(now);

  if (reminder.recurrence === "once" && reminder.scheduledDate) {
    const configuredDate = new Date(reminder.scheduledDate);
    scheduledFor.setFullYear(
      configuredDate.getFullYear(),
      configuredDate.getMonth(),
      configuredDate.getDate(),
    );
  }

  scheduledFor.setHours(hours, minutes, 0, 0);
  return scheduledFor;
};

const authorizeReminderPatient = async (req, res, next) => {
  try {
    const reminder = await Reminder.findById(req.params.id);

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: "Reminder not found",
      });
    }

    const User = require("../models/User");
    const CaregiverPatientConnection = require("../models/CaregiverPatientConnection");

    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!["patient","caregiver"].includes(user.role)) return res.sendStatus(403);
    // Patient can access only their own reminders.
    if (user.role === "patient") {
      if (
        !user.patientId ||
        String(user.patientId) !== String(reminder.patientId)
      ) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to access this reminder",
        });
      }
    }

    // Caregivers can access
    // reminders only for patients with an accepted connection.
    if (user.role === "caregiver") {
      const connection =
        await CaregiverPatientConnection.findOne({
          caregiverId: user._id,
          patientId: reminder.patientId,
          status: "accepted",
        });

      if (!connection) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to access this reminder",
        });
      }
    }

    req.authorizedRole = user.role;
    req.reminder = reminder;
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to verify reminder access",
      error: error.message,
    });
  }
};
router.get("/:id/image", protect, authorizeReminderPatient, async (req,res,next)=>{
  try {
    const item = await Reminder.findOne({_id:req.reminder._id,active:true,hasImage:true})
      .select("+image +imageType");
    if (!item?.image?.length) return res.sendStatus(404);
    res.set({"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"});
    res.type(item.imageType).send(item.image);
  } catch (error) { next(error); }
});

router.get("/:id/voice",protect,authorizeReminderPatient,async(req,res)=>{
  const recording=await Reminder.findOne({_id:req.reminder._id,active:true,hasVoice:true}).select("+voice +voiceType");
  if(!recording?.voice?.length) return res.sendStatus(404);
  res.set({"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"});
  res.type(recording.voiceType).send(recording.voice);
});

// Get all reminders for a patient
// Two calendar weeks, independent of the general 30-entry history limit.
function attachHistory(reminders, {records}) {
  return reminders.map(r => r.caregiverConfigured ? {
    ...r.toObject(), medicationRecords:records.filter(log=>log.id===String(r._id))
  } : r);
}

async function medicationHistory(patientId, now = new Date()) {
  const start = new Date(now);
  start.setHours(0,0,0,0);
  start.setDate(start.getDate()-15); // Include edge dates across UTC offsets.
  const logs = await ReminderLog.find({
    patientId, reminderType:"medicine", caregiverConfigured:true,
    scheduledFor:{$gte:start, $lte:now}
  }).select("reminderId reminderTitle scheduledTime scheduledFor status timeZone").sort({scheduledFor:-1}).lean();
  const day = date => [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"),
    String(date.getDate()).padStart(2,"0")].join("-");
  const zone=logs[0]?.timeZone;
  return {today:zone?zonedDay(now,zone):day(now), records:logs.map(log=>({
    id:String(log.reminderId), title:log.reminderTitle, time:log.scheduledTime,
    day:log.timeZone?zonedDay(log.scheduledFor,log.timeZone):day(log.scheduledFor), status:log.status
  }))};
}

router.get("/:patientId", protect, authorizePatient, async (req, res) => {
  try {
    const reminders = await Reminder.find({
      patientId: req.params.patientId,
      active: true,
    }).sort({
      scheduledDate: 1,
      scheduledTime: 1,
    });

    res.json({
      success: true,
      count: reminders.length,
      reminders: req.query.medication === "1" && reminders.some(r=>r.caregiverConfigured)
        ? attachHistory(reminders, await medicationHistory(req.params.patientId))
        : reminders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch reminders",
      error: error.message,
    });
  }
});

// Create a reminder
router.post("/", protect, parseReminder, authorizePatient, async (req, res) => {
  try {
    const created = await Reminder.create({
      ...reminderFields(req), patientId:req.body.patientId,
      createdBy: req.user.userId,
    });
    const reminder = created.toObject ? created.toObject() : {...created};
    delete reminder.image;
    delete reminder.imageType;
    delete reminder.voice;
    delete reminder.voiceType;

    const { emitPatientEvent } = require("../sockets/socketServer");
    emitPatientEvent(req.app.get("io"), reminder.patientId, "reminder:updated", {
      action: "created",
      reminder,
    });

    res.status(201).json({
      success: true,
      message: "Reminder created successfully",
      reminder,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Failed to create reminder",
      error: error.message,
    });
  }
});

// Update a reminder
// Mark a reminder as completed
// Mark a reminder as completed
router.post(
  "/:id/complete",
  protect,
  authorizeReminderPatient,
  async (req, res) => {
    try {
      const reminder = await Reminder.findById(req.params.id);

      if (!reminder) {
        return res.status(404).json({
          success: false,
          message: "Reminder not found",
        });
      }

      const now = new Date();

      const [hours, minutes] = reminder.scheduledTime.split(":").map(Number);

      if (Number.isNaN(hours) || Number.isNaN(minutes)) {
        return res.status(400).json({
          success: false,
          message: "Invalid reminder time",
        });
      }

      let scheduledFor = getScheduledFor(reminder, now);
      let completedAt = now;
      let scheduledTime = reminder.scheduledTime;
      // Replay the original local calendar day, even after midnight or a restart.
      if (req.body?.occurrence !== undefined) {
        const { occurrence } = req.body;
        scheduledTime = req.body.scheduledTime ?? scheduledTime;
        if (typeof scheduledTime !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(scheduledTime))
          return res.status(400).json({message:"Invalid scheduled time"});
        completedAt = new Date(req.body.completedAt);
        const day = new Date(occurrence+"T00:00:00");
        if (typeof occurrence !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(occurrence) ||
            !Number.isFinite(day.getTime()) || day.getDate()!==Number(occurrence.slice(-2)) ||
            !Number.isFinite(completedAt.getTime()) ||
            completedAt.getTime() > now.getTime()+300000 ||
            completedAt.getTime() < reminder.createdAt?.getTime()-300000 ||
            Math.abs(Date.parse(occurrence+"T"+scheduledTime+"Z")-completedAt.getTime()) > 15*3600000 ||
            (reminder.recurrence==="weekly" && reminder.daysOfWeek?.length && !reminder.daysOfWeek.includes(day.getDay()))) {
          return res.status(400).json({message:"Invalid completion date"});
        }
        scheduledFor = getScheduledFor({scheduledTime,scheduledDate:reminder.scheduledDate,recurrence:reminder.recurrence},day);
        if (reminder.recurrence==="once" && Math.abs(scheduledFor-day)>36*3600000)
          return res.status(400).json({message:"Invalid reminder occurrence"});
      }
      if (reminder.caregiverConfigured && reminder.timeZone) {
        const date=req.body?.occurrence || zonedDay(completedAt,reminder.timeZone);
        scheduledFor=medicationInstant(date,scheduledTime,reminder.timeZone);
        if (!scheduledFor || (reminder.recurrence==="once" &&
            date!==reminder.scheduledDate.toISOString().slice(0,10))) {
          return res.status(400).json({message:"Invalid medication occurrence"});
        }
      }
      const log = await ReminderLog.findOneAndUpdate(
        {
          reminderId: reminder._id,
          patientId: reminder.patientId,
          scheduledFor,
        },
        {
          reminderId: reminder._id,
          patientId: reminder.patientId,
          timeZone: reminder.timeZone,
          reminderType: reminder.type,
          caregiverConfigured: !!reminder.caregiverConfigured,
          reminderTitle: reminder.title,
          scheduledTime,
          scheduledFor,
          status: "completed",
          completedAt,
        },
        {
          returnDocument: "after",
          upsert: true,
          setDefaultsOnInsert: true,
        },
      );

      const { emitPatientEvent } = require("../sockets/socketServer");
      emitPatientEvent(req.app.get("io"), reminder.patientId, "reminder:updated", {
        action: "completed",
        reminderId: String(reminder._id),
        log,
      });

      res.json({
        success: true,
        message: "Reminder marked as completed",
        log,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to complete reminder",
        error: error.message,
      });
    }
  },
);
// Mark a reminder as missed
router.post(
  "/:id/missed",
  protect,
  authorizeReminderPatient,
  async (req, res) => {
    try {
      const reminder = await Reminder.findById(req.params.id);

      if (!reminder) {
        return res.status(404).json({
          success: false,
          message: "Reminder not found",
        });
      }

      const now = new Date();

      const result = await recordMissed(reminder, dueOccurrence(reminder, now), now);
      if (!result) {
        return res.status(400).json({ success: false, message: "No reminder is past the 5-minute response window" });
      }
      const { log } = result;
      if (!result.created) {
        return res.json({ success: true, message: "Reminder already recorded", log });
      }

      const { emitPatientEvent } = require("../sockets/socketServer");
      emitPatientEvent(req.app.get("io"), reminder.patientId, "reminder:updated", {
        action: "missed",
        reminderId: String(reminder._id),
        log,
      });

      res.json({
        success: true,
        message: "Reminder marked as missed",
        log,
      });
    } catch (error) {
      console.error("Failed to mark reminder as missed:", error);

      res.status(500).json({
        success: false,
        message: "Failed to mark reminder as missed",
        error: error.message,
      });
    }
  },
);

router.put("/:id", protect, authorizeReminderPatient, parseReminder, async (req, res) => {
  try {
    const reminder = await Reminder.findByIdAndUpdate(req.params.id, { $set: reminderFields(req) }, {
      returnDocument: "after",
      runValidators: true,
    });

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: "Reminder not found",
      });
    }

    const { emitPatientEvent } = require("../sockets/socketServer");
    emitPatientEvent(req.app.get("io"), reminder.patientId, "reminder:updated", {
      action: "updated",
      reminder,
    });

    res.json({
      success: true,
      message: "Reminder updated successfully",
      reminder,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Failed to update reminder",
      error: error.message,
    });
  }
});

// Delete/deactivate a reminder
router.delete("/:id", protect, authorizeReminderPatient, async (req, res) => {
  try {
    const reminder = await Reminder.findByIdAndUpdate(
      req.params.id,
      { active: false },
      { returnDocument: "after" },
    );

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: "Reminder not found",
      });
    }

    const { emitPatientEvent } = require("../sockets/socketServer");
    emitPatientEvent(req.app.get("io"), reminder.patientId, "reminder:updated", {
      action: "deleted",
      reminderId: String(reminder._id),
    });

    res.json({
      success: true,
      message: "Reminder deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete reminder",
      error: error.message,
    });
  }
});

// Get reminder adherence for a patient
router.get(
  "/:patientId/adherence",
  protect,
  authorizePatient,
  async (req, res) => {
    try {
      const patientId = req.params.patientId;

      const reminders = await Reminder.find({
        patientId,
        active: true,
      });

      const now = new Date();

      for (const reminder of reminders) {
        await recordMissed(reminder, dueOccurrence(reminder, now), now);
      }

      // Get all logs after missed detection
      const logs = await ReminderLog.find({
        patientId,
      })
        .populate("reminderId", "title type scheduledTime recurrence")
        .sort({ scheduledFor: -1 })
        .limit(30);

      // Keep the dashboard's recent adherence window separate from lifetime totals.
      const history = req.query.history === "all"
        ? await Promise.all(["completed", "missed"].map(status =>
            ReminderLog.countDocuments({ patientId, status })))
        : null;

      const completed = logs.filter((log) => log.status === "completed").length;

      const missed = logs.filter((log) => log.status === "missed").length;

      const total = logs.length;

      const adherenceRate =
        total > 0 ? Math.round((completed / total) * 100) : 0;

      res.json({
        success: true,
        ...(req.query.medication === "1" && req.authorizedRole === "caregiver" &&
          {medication:await medicationHistory(patientId, now)}),
        ...(history && { history: { completed: history[0], missed: history[1] } }),
        adherence: {
          total,
          completed,
          missed,
          adherenceRate,
          logs,
        },
      });
    } catch (error) {
      console.error("Reminder adherence error:", error);

      res.status(500).json({
        success: false,
        message: "Failed to fetch reminder adherence",
        error: error.message,
      });
    }
  },
);

module.exports = router;

const mongoose = require("mongoose");

const reminderSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },

    type: {
      type: String,
      enum: [
        "medicine",
        "hydration",
        "daily_activity",
        "appointment",
      ],
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    scheduledDate: {
      type: Date,
      default: null,
    },

    scheduledTime: {
      type: String,
      required: true,
    },

    recurrence: {
      type: String,
      enum: ["once", "daily", "weekly"],
      default: "once",
    },

    daysOfWeek: {
      type: [Number],
      default: [],
    },

    active: {
      type: Boolean,
      default: true,
    },

    hasImage: { type: Boolean, default: false },
    image: { type: Buffer, select: false },
    imageType: { type: String, select: false },
    hasVoice: { type: Boolean, default: false },
    voice: { type: Buffer, select: false },
    voiceType: { type: String, select: false },
    timeZone: String,
    caregiverConfigured: { type: Boolean, default: false },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

const Reminder = mongoose.model("Reminder", reminderSchema);

module.exports = Reminder;

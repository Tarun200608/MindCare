const mongoose = require("mongoose");

const asset = new mongoose.Schema({ mimeType: String, data: { type: Buffer, select: false } }, { _id: false });
const content = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
  kind: { type: String, enum: ["music", "memory"], required: true },
  title: { type: String, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 600 },
  dateLabel: { type: String, trim: true, maxlength: 60 },
  favorite: { type: Boolean, default: false },
  hidden: { type: Boolean, default: false },
  photo: asset,
  audio: asset,
}, { timestamps: true });
content.index({ patientId: 1, kind: 1, hidden: 1, favorite: -1, createdAt: -1 });

module.exports = mongoose.model("MindActivityContent", content);

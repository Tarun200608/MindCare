const mongoose = require("mongoose");

const elderMessageSchema = new mongoose.Schema({
  senderPatientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required() { return !this.senderCaregiverId; } },
  receiverPatientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required() { return !this.receiverCaregiverId; } },
  senderCaregiverId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  receiverCaregiverId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  type: { type: String, enum: ["text", "audio", "call"], required: true },
  text: { type: String, trim: true, maxlength: 1000, default: "" },
  call: {
    mode: { type: String, enum: ["audio", "video"], required() { return this.type === "call"; } },
    outcome: { type: String, enum: ["answered", "missed"], required() { return this.type === "call"; } },
  },
  audio: { filename: String, mimeType: String, durationMs: Number, waveform: { type: [Number], default: undefined } },
}, { timestamps: true });

elderMessageSchema.index({ senderPatientId: 1, receiverPatientId: 1, createdAt: -1 });
elderMessageSchema.index({ senderCaregiverId: 1, receiverPatientId: 1, createdAt: -1 }, { partialFilterExpression: { senderCaregiverId: { $exists: true } } });
elderMessageSchema.index({ receiverCaregiverId: 1, senderPatientId: 1, createdAt: -1 }, { partialFilterExpression: { receiverCaregiverId: { $exists: true } } });
module.exports = mongoose.model("ElderMessage", elderMessageSchema);

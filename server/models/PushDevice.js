const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  installation: { type: String, required: true, unique: true },
  token: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  role: { type: String, enum: ["patient", "caregiver"], required: true },
}, { timestamps: true });
schema.index({ updatedAt: 1 }, { expireAfterSeconds: 90 * 86400 });
module.exports = mongoose.model("PushDevice", schema);

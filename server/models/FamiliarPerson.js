const mongoose = require("mongoose");

const familiarPersonSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    relationship: { type: String, trim: true, maxlength: 80, default: "" },
    nameAudio: {
      mimeType: String,
      data: { type: Buffer, select: false },
    },
    photo: {
      filename: { type: String, required: true },
      mimeType: { type: String, required: true },
      // Keep the image with its metadata in MongoDB. Render's local filesystem
      // is ephemeral, so a filename alone is not durable in production.
      data: { type: Buffer },
      uploadedAt: { type: Date, default: Date.now },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

familiarPersonSchema.index({ patientId: 1, isActive: 1, name: 1 });

module.exports = mongoose.model("FamiliarPerson", familiarPersonSchema);

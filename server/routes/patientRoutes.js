const express = require("express");
const multer = require("multer");
const { isValidObjectId } = require("mongoose");
const Patient = require("../models/Patient");
const User = require("../models/User");
const ElderConnection = require("../models/ElderConnection");
const CaregiverPatientConnection = require("../models/CaregiverPatientConnection");
const { protect, authorizePatient } = require("../middleware/authMiddleware");

const router = express.Router();
const uploadPhoto = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 } }).single("photo");

function photoType(bytes) {
  if (!bytes || bytes.length < 12) return null;
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  return null;
}

router.put("/:id/profile-photo", protect, async (req, res, next) => {
  const id = req.params.id;
  if (!isValidObjectId(id)) return res.status(404).json({ message: "Patient not found" });
  const owner = await User.exists({ _id: req.user.userId, role: "patient", patientId: id });
  if (!owner) return res.status(403).json({ message: "Only the patient can update this profile photo" });
  uploadPhoto(req, res, (error) => {
    if (error) return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ message: "Choose one image no larger than 5 MB" });
    next();
  });
}, async (req, res) => {
  const imageType = photoType(req.file?.buffer);
  if (!imageType) return res.status(415).json({ message: "Choose a JPEG, PNG, or WebP image" });
  const profilePhotoUpdatedAt = new Date();
  const result = await Patient.updateOne({ _id: req.params.id }, {
    $set: { profilePhoto: req.file.buffer, profilePhotoType: imageType, profilePhotoUpdatedAt },
  });
  if (!result.matchedCount) return res.status(404).json({ message: "Patient not found" });
  res.json({ profilePhotoUpdatedAt });
});

router.get("/:id/profile-photo", protect, async (req, res) => {
  const id = req.params.id;
  if (!isValidObjectId(id)) return res.sendStatus(404);
  const viewer = await User.findById(req.user.userId).select("role patientId");
  let allowed = false;
  if (viewer?.role === "patient" && viewer.patientId) {
    allowed = String(viewer.patientId) === id || Boolean(await ElderConnection.exists({
      status: "accepted",
      $or: [{ senderPatientId: viewer.patientId, receiverPatientId: id }, { senderPatientId: id, receiverPatientId: viewer.patientId }],
    }));
  } else if (viewer?.role === "caregiver") {
    allowed = Boolean(await CaregiverPatientConnection.exists({ caregiverId: viewer._id, patientId: id, status: "accepted" }));
  }
  if (!allowed) return res.sendStatus(403);
  const patient = await Patient.findById(id).select("+profilePhoto +profilePhotoType");
  if (!patient?.profilePhoto?.length || !patient.profilePhotoType) return res.sendStatus(404);
  res.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
  res.type(patient.profilePhotoType).send(Buffer.from(patient.profilePhoto));
});

// Create a new patient
router.post("/", async (req, res) => {
  try {
    const patientCode = `MNR-P-${Math.random()
      .toString(36)
      .substring(2, 8)
      .toUpperCase()}`;

    const { name, age, gender, language, caregiverName, caregiverPhone } = req.body;
    const patient = await Patient.create({ name, age, gender, language, caregiverName, caregiverPhone, patientCode });

    res.status(201).json({
      success: true,
      message: "Patient created successfully",
      patient,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Failed to create patient",
      error: error.message,
    });
  }
});

// Get one patient
router.get("/:id", protect, authorizePatient, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (
      user.role === "caregiver" &&
      String(user.patientId) !== String(req.params.id)
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this patient",
      });
    }
    const patient = await Patient.findById(req.params.id);

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    const connections = await CaregiverPatientConnection.find({ patientId: patient._id, status: "accepted" })
      .sort({ acceptedAt: -1, _id: -1 })
      .populate({ path: "caregiverId", select: "name phone", match: { role: "caregiver" } });
    const connectedCaregiver = connections.find(({ caregiverId }) => caregiverId?.name)?.caregiverId;
    res.json({
      success: true,
      patient: { ...patient.toJSON(), connectedCaregiverName: connectedCaregiver?.name, connectedCaregiverPhone: connectedCaregiver?.phone },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch patient",
      error: error.message,
    });
  }
});

// Update one patient
router.put("/:id", protect, authorizePatient, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (
      user.role === "caregiver" &&
      String(user.patientId) !== String(req.params.id)
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this patient",
      });
    }
    const allowedFields = [
      "name",
      "age",
      "gender",
      "language",
      "caregiverName",
      "caregiverPhone",
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const patient = await Patient.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: "after",
      runValidators: true,
    });

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient not found",
      });
    }

    res.json({
      success: true,
      message: "Patient updated successfully",
      patient,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Failed to update patient",
      error: error.message,
    });
  }
});

module.exports = router;

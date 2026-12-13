const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const express = require("express");
const multer = require("multer");
const FamiliarPerson = require("../models/FamiliarPerson");
const { protect, authorizePatient } = require("../middleware/authMiddleware");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 2 },
  fileFilter: (_req, file, callback) => {
    const types = file.fieldname === "nameAudio"
      ? ["audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/wav", "audio/x-wav", "audio/webm", "audio/ogg"]
      : ["image/jpeg", "image/png", "image/webp"];
    callback(types.includes(file.mimetype) ? null : new Error("Unsupported photo or audio format"), true);
  },
});
const fields = upload.fields([{ name: "photo", maxCount: 1 }, { name: "nameAudio", maxCount: 1 }]);
const receiveFiles = (req, res, next) => fields(req, res, (error) => {
  if (error) return res.status(400).json({ success: false, message: error.message });
  next();
});
const uploadDirectory = path.join(__dirname, "..", "uploads", "familiar-people");

const ensurePatientOnly = (req, res, next) => {
  if (req.user.role !== "patient") {
    return res.status(403).json({ success: false, message: "Only patients can start familiarity training" });
  }
  next();
};

const createPhoto = (file) => {
  const extension = file.mimetype === "image/png" ? ".png" : file.mimetype === "image/webp" ? ".webp" : ".jpg";
  const filename = `${crypto.randomUUID()}${extension}`;
  return { filename, mimeType: file.mimetype, data: file.buffer };
};

const personResponse = (person) => {
  const result = person.toObject();
  if (result.photo) delete result.photo.data;
  if (result.nameAudio) delete result.nameAudio.data;
  return result;
};

const authorizedPerson = async (req, res, next) => {
  const person = await FamiliarPerson.findById(req.params.personId);
  if (!person) return res.status(404).json({ success: false, message: "Familiar person not found" });
  req.params.patientId = String(person.patientId);
  req.familiarPerson = person;
  return authorizePatient(req, res, next);
};

router.get("/:patientId", protect, authorizePatient, async (req, res) => {
  const people = await FamiliarPerson.find({ patientId: req.params.patientId, isActive: true })
    .select("name relationship nameAudio.mimeType photo.filename photo.mimeType photo.uploadedAt createdAt")
    .sort({ name: 1 });
  res.json({ success: true, people });
});

router.post("/", protect, receiveFiles, authorizePatient, async (req, res) => {
  try {
    const name = req.body.name?.trim();
    const photo = req.files?.photo?.[0];
    const nameAudio = req.files?.nameAudio?.[0];
    if (!name || !photo) {
      return res.status(400).json({ success: false, message: "A name and photo are required" });
    }
    if (req.user.role !== "caregiver") {
      return res.status(403).json({ success: false, message: "Only connected caregivers can add familiar people" });
    }

    const person = await FamiliarPerson.create({
      patientId: req.body.patientId,
      createdBy: req.user.userId,
      name,
      relationship: req.body.relationship,
      photo: createPhoto(photo),
      nameAudio: nameAudio ? { mimeType: nameAudio.mimetype, data: nameAudio.buffer } : undefined,
    });
    const { emitPatientEvent } = require("../sockets/socketServer");
    emitPatientEvent(req.app.get("io"), person.patientId, "familiarity:updated", { action: "created" });
    return res.status(201).json({ success: true, person: personResponse(person) });
  } catch (error) {
    return res.status(400).json({ success: false, message: "Could not save familiar person", error: error.message });
  }
});

router.put("/:personId", protect, receiveFiles, authorizedPerson, async (req, res) => {
  try {
    if (req.user.role !== "caregiver") {
      return res.status(403).json({ success: false, message: "Only connected caregivers can edit familiar people" });
    }

    const name = req.body.name?.trim();
    const photo = req.files?.photo?.[0];
    const nameAudio = req.files?.nameAudio?.[0];
    if (!name && !photo && !nameAudio && req.body.removeNameAudio !== "true" && req.body.relationship === undefined) {
      return res.status(400).json({ success: false, message: "Provide a name or a replacement photo" });
    }

    const previousFilename = req.familiarPerson.photo?.filename;
    if (name) req.familiarPerson.name = name;
    if (req.body.relationship !== undefined) req.familiarPerson.relationship = req.body.relationship;
    if (photo) req.familiarPerson.photo = createPhoto(photo);
    if (nameAudio) req.familiarPerson.nameAudio = { mimeType: nameAudio.mimetype, data: nameAudio.buffer };
    else if (req.body.removeNameAudio === "true") req.familiarPerson.nameAudio = undefined;
    await req.familiarPerson.save();

    if (photo && previousFilename && previousFilename !== req.familiarPerson.photo.filename) {
      fs.unlink(path.join(uploadDirectory, previousFilename), () => {});
    }

    const { emitPatientEvent } = require("../sockets/socketServer");
    emitPatientEvent(req.app.get("io"), req.familiarPerson.patientId, "familiarity:updated", { action: "updated" });
    return res.json({ success: true, person: personResponse(req.familiarPerson) });
  } catch (error) {
    return res.status(400).json({ success: false, message: "Could not update familiar person", error: error.message });
  }
});

router.delete("/:personId", protect, authorizedPerson, async (req, res) => {
  if (req.user.role !== "caregiver") {
    return res.status(403).json({ success: false, message: "Only caregivers can remove familiar people" });
  }
  req.familiarPerson.isActive = false;
  await req.familiarPerson.save();
  const { emitPatientEvent } = require("../sockets/socketServer");
  emitPatientEvent(req.app.get("io"), req.familiarPerson.patientId, "familiarity:updated", { action: "removed" });
  return res.json({ success: true });
});

// Images are never public URLs. The browser fetches this endpoint with its
// bearer token and displays the returned Blob locally.
router.get("/photo/:personId", protect, authorizedPerson, (req, res) => {
  const { photo } = req.familiarPerson;
  if (photo?.data?.length) {
    res.type(photo.mimeType);
    return res.send(photo.data);
  }

  // Preserve local access to photos uploaded before this change. Production
  // uploads are stored in MongoDB and do not depend on this fallback.
  const filePath = path.join(uploadDirectory, photo.filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ success: false, message: "Photo not found" });
  res.type(photo.mimeType);
  return res.sendFile(filePath);
});

router.get("/name-audio/:personId", protect, authorizedPerson, async (req, res) => {
  const person = await FamiliarPerson.findOne({ _id: req.familiarPerson._id, isActive: true }).select("nameAudio.mimeType +nameAudio.data");
  const audio = person?.nameAudio;
  if (!audio?.data?.length) return res.sendStatus(404);
  res.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
  res.type(audio.mimeType).send(audio.data);
});

router.get("/training/:patientId", protect, authorizePatient, ensurePatientOnly, async (req, res) => {
  const patient = await require("../models/Patient").findById(req.params.patientId).select("mindActivities.recognitionEnabled");
  if (patient?.mindActivities?.recognitionEnabled === false) return res.sendStatus(403);
  const people = await FamiliarPerson.find({ patientId: req.params.patientId, isActive: true })
    .select("name")
    .lean();
  if (people.length < 2) {
    return res.status(400).json({ success: false, message: "At least two familiar people are needed before training can begin" });
  }
  const excludedIds = new Set(
    String(req.query.exclude || "")
      .split(",")
      .filter(Boolean),
  );
  const availablePeople = people.filter(
    (person) => !excludedIds.has(String(person._id)),
  );
  if (availablePeople.length === 0) {
    return res.status(400).json({ success: false, message: "All familiar people have already been shown in this session" });
  }
  const subject = availablePeople[Math.floor(Math.random() * availablePeople.length)];
  const options = [...people]
    .sort(() => Math.random() - 0.5)
    .slice(0, Math.min(4, people.length));
  if (!options.some((person) => String(person._id) === String(subject._id))) {
    options[options.length - 1] = subject;
  }
  options.sort(() => Math.random() - 0.5);
  return res.json({
    success: true,
    question: {
      photoPersonId: subject._id,
      options: options.map((person) => ({ id: person._id, name: person.name })),
      correctPersonId: subject._id,
    },
    totalQuestions: Math.min(5, people.length),
  });
});

module.exports = router;

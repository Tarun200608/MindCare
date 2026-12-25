const express = require("express");
const multer = require("multer");
const { isObjectIdOrHexString } = require("mongoose");
const { protect, authorizePatient } = require("../middleware/authMiddleware");
const Patient = require("../models/Patient");
const Content = require("../models/MindActivityContent");
const Engagement = require("../models/MindActivityEngagement");

const router = express.Router();
const photos = ["image/jpeg", "image/png", "image/webp"];
const audio = ["audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/wav", "audio/x-wav", "audio/webm", "audio/ogg", "audio/flac"];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 2, fields: 6, fieldSize: 4096 },
  fileFilter: (_req, file, done) => {
    const types = file.fieldname === "photo" ? photos : audio;
    done(types.includes(file.mimetype) ? null : new Error("Unsupported media format"), types.includes(file.mimetype));
  },
}).fields([{ name: "photo", maxCount: 1 }, { name: "audio", maxCount: 1 }]);
const caregiver = (req, res, next) => req.user.role === "caregiver"
  ? next() : res.status(403).json({ message: "Only connected caregivers can manage this content." });
const patientOnly = (req, res, next) => req.user.role === "patient" ? next() : res.sendStatus(403);
const validId = (value) => typeof value === "string" && isObjectIdOrHexString(value);
const view = (entry) => ({
  _id: entry._id, kind: entry.kind, title: entry.title, description: entry.description,
  dateLabel: entry.dateLabel, favorite: entry.favorite, hasPhoto: Boolean(entry.photo?.mimeType), hasAudio: Boolean(entry.audio?.mimeType),
  hidden: entry.hidden, updatedAt: entry.updatedAt,
});
const filter = (req) => ({ _id: req.params.itemId, patientId: req.params.patientId, hidden: false });
const receiveMedia = (req, res, next) => upload(req, res, (error) => {
  if (error) return res.status(400).json({ message: error.message });
  if (req.files?.photo?.[0]?.size > 4 * 1024 * 1024) return res.status(400).json({ message: "Photographs can be up to 4 MB." });
  next();
});

router.use("/:patientId", protect, (req, res, next) => validId(req.params.patientId) ? next() : res.sendStatus(400), authorizePatient);

// Content changes are separate from patient results. Never broadcast private media.
router.use("/:patientId", (req,res,next)=>{
  const patientId = req.params.patientId;
  if (req.method!=="GET" && /^\/(settings|content|recall)(\/|$)/.test(req.path)
      && !["/recall/sessions","/recall/speech"].includes(req.path)) {
    res.once("finish",()=>{
      if (res.statusCode>=200 && res.statusCode<300) {
        const {emitPatientEvent}=require("../sockets/socketServer");
        emitPatientEvent(req.app.get("io"),patientId,"activities:changed",{});
      }
    });
  }
  next();
});
require("./recallRoutes")(router, caregiver, patientOnly);
router.get("/:patientId/settings", async (req, res) => {
  const patient = await Patient.findById(req.params.patientId).select("mindActivities basket.enabled");
  if (!patient) return res.sendStatus(404);
  res.json({ settings: patient.mindActivities, basketEnabled:patient.basket?.enabled!==false });
});
router.put("/:patientId/settings", async (req, res) => {
  const { difficulty, recognitionEnabled } = req.body || {};
  if (![1, 2, 3].includes(difficulty) || typeof recognitionEnabled !== "boolean") return res.sendStatus(400);
  const updates = { "mindActivities.difficulty": difficulty, "mindActivities.recognitionEnabled": recognitionEnabled };
  const { routineSteps } = req.body;
  if (routineSteps !== undefined) {
    if (!Array.isArray(routineSteps) || routineSteps.length !== 4 ||
        !routineSteps.every(row => Array.isArray(row) && [0,3,4,5].includes(row.length) &&
          new Set(row).size === row.length && row.every(id => Number.isInteger(id) && id >= 0 && id < 15))) {
      return res.status(400).json({ message: "Choose unique steps for each routine." });
    }
    updates["mindActivities.routineSteps"] = routineSteps;
  }
  const patient = await Patient.findByIdAndUpdate(req.params.patientId, { $set: updates }, { returnDocument: "after", runValidators: true });
  if (!patient) return res.sendStatus(404);
  res.json({ settings: patient.mindActivities });
});
router.get("/:patientId/content", async (req, res) => {
  if (!["music", "memory"].includes(req.query.kind)) return res.sendStatus(400);
  const items = await Content.find({ patientId: req.params.patientId, kind: req.query.kind, ...(req.user.role === "patient" && { hidden: false }) }).sort({ favorite: -1, createdAt: -1 });
  res.json({ items: items.map(view) });
});
router.get("/:patientId/content/:itemId/:asset", async (req, res) => {
  const { asset, itemId } = req.params;
  if (!["photo", "audio"].includes(asset) || !validId(itemId)) return res.sendStatus(404);
  const query = filter(req);
  if (req.user.role === "caregiver") delete query.hidden;
  const item = await Content.findOne(query).select(`+${asset}.data`);
  const file = item?.[asset];
  if (!file?.data) return res.sendStatus(404);
  res.set({ "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" });
  res.type(file.mimeType).send(file.data);
});
const saveContent = async (req, res) => {
  const { itemId, patientId } = req.params;
  if (itemId && !validId(itemId)) return res.sendStatus(404);
  const existing = itemId ? await Content.findOne(filter(req)) : null;
  if (itemId && !existing) return res.sendStatus(404);
  const kind = existing?.kind || req.body.kind;
  if (!["music", "memory"].includes(kind)) return res.sendStatus(400);
  const changes = { kind };
  for (const field of ["title", "description", "dateLabel"]) {
    if (typeof req.body[field] === "string") changes[field] = req.body[field].trim();
  }
  if (req.body.favorite !== undefined) changes.favorite = req.body.favorite === "true";
  for (const field of ["photo", "audio"]) {
    const file = req.files?.[field]?.[0];
    if (file) changes[field] = { mimeType: file.mimetype, data: file.buffer };
  }
  if (kind === "music" && (!(changes.title ?? existing?.title) || !(changes.audio || existing?.audio?.mimeType)))
    return res.status(400).json({ message: "A song title and audio are required." });
  if (kind === "memory" && !(changes.photo || existing?.photo?.mimeType))
    return res.status(400).json({ message: "A photograph is required." });
  try {
    const saved = existing
      ? await Content.findOneAndUpdate(filter(req), { $set: changes }, { returnDocument: "after", runValidators: true })
      : await Content.create({ ...changes, patientId });
    if (!saved) return res.sendStatus(404);
    res.status(existing ? 200 : 201).json({ item: view(saved) });
  } catch (error) {
    if (error.name === "ValidationError") return res.status(400).json({ message: "Check the text field lengths and media." });
    throw error;
  }
};
router.post("/:patientId/content", receiveMedia, saveContent);
router.put("/:patientId/content/:itemId", receiveMedia, saveContent);
router.delete("/:patientId/content/:itemId", async (req, res) => {
  if (!validId(req.params.itemId)) return res.sendStatus(404);
  const query = filter(req);
  const result = req.user.role === "patient" && req.query.manage !== "1"
    ? await Content.updateOne({ ...query, kind: "memory" }, { $set: { hidden: true } })
    : await Content.deleteOne({ _id: query._id, patientId: query.patientId });
  if (!(result.deletedCount || result.matchedCount)) return res.sendStatus(404);
  res.sendStatus(204);
});
router.post("/:patientId/engagement", patientOnly, async (req, res) => {
  const { mode, durationSeconds } = req.body || {};
  if (!["rememberTogether", "music", "memoryLane"].includes(mode) || !Number.isInteger(durationSeconds) || durationSeconds < 1 || durationSeconds > 86400)
    return res.sendStatus(400);
  const { sessionId } = req.body;
  const patientId = req.params.patientId;
  if (sessionId !== undefined) {
    if (typeof sessionId !== "string" || !/^[\w-]{12,50}$/.test(sessionId)) return res.sendStatus(400);
    const result = await Engagement.updateOne({ patientId, sessionId },
      { $setOnInsert: { patientId, sessionId, mode, durationSeconds } }, { upsert: true, runValidators: true });
    if (!result.upsertedCount) return res.sendStatus(201);
  } else await Engagement.create({ patientId, mode, durationSeconds });
  const { emitPatientEvent } = require("../sockets/socketServer");
  await emitPatientEvent(req.app.get("io"), req.params.patientId, "activity:updated", { mode });
  res.sendStatus(201);
});
router.get("/:patientId/engagement", caregiver, async (req, res) => {
  const entries = await Engagement.find({ patientId: req.params.patientId }).sort({ createdAt: -1 }).limit(req.query.history === "all" ? 0 : 20);
  res.json({ entries });
});

module.exports = router;

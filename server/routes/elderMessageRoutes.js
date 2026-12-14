const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const express = require("express");
const multer = require("multer");
const { isObjectIdOrHexString } = require("mongoose");
const User = require("../models/User");
const ElderConnection = require("../models/ElderConnection");
const ElderMessage = require("../models/ElderMessage");
const CaregiverPatientConnection = require("../models/CaregiverPatientConnection");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();
const audioDirectory = path.join(__dirname, "..", "uploads", "elder-messages");
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 }, fileFilter: (_req, file, done) => done(null, /^audio\//.test(file.mimetype)) });

const loadAccount = async (req, res, next) => {
  const user = await User.findById(req.user.userId).select("role patientId");
  if (!user || !(user.role === "caregiver" || (user.role === "patient" && user.patientId))) {
    return res.status(403).json({ success: false, message: "Messaging is unavailable for this account" });
  }
  req.messageOwner = { id: user.role === "caregiver" ? user._id : user.patientId, role: user.role };
  next();
};
const contactKey = (role, id) => role === "caregiver" ? `caregiver-${id}` : String(id);
const participantField = (direction, role) => `${direction}${role === "caregiver" ? "Caregiver" : "Patient"}Id`;
const directionFilter = (sender, receiver) => ({
  [participantField("sender", sender.role)]: sender.id,
  [participantField("receiver", receiver.role)]: receiver.id,
});
const threadFilter = (owner, peer) => ({ $or: [directionFilter(owner, peer), directionFilter(peer, owner)] });
const acceptedPeer = async (owner, key) => {
  const role = key.startsWith("caregiver-") ? "caregiver" : "patient";
  const id = role === "caregiver" ? key.slice("caregiver-".length) : key;
  if (!isObjectIdOrHexString(id) || owner.role === "caregiver" && role === "caregiver") return null;
  if (owner.role === "patient" && role === "patient") {
    const connection = await ElderConnection.exists({ status: "accepted", $or: [
      { senderPatientId: owner.id, receiverPatientId: id },
      { senderPatientId: id, receiverPatientId: owner.id },
    ] });
    return connection ? { id, role } : null;
  }
  const connection = await CaregiverPatientConnection.exists({
    status: "accepted",
    caregiverId: role === "caregiver" ? id : owner.id,
    patientId: role === "patient" ? id : owner.id,
  });
  return connection ? { id, role } : null;
};
const saveAudio = (file) => { fs.mkdirSync(audioDirectory, { recursive: true }); const extension = file.mimetype.includes("ogg") ? ".ogg" : file.mimetype.includes("mp4") ? ".m4a" : ".webm"; const filename = `${crypto.randomUUID()}${extension}`; fs.writeFileSync(path.join(audioDirectory, filename), file.buffer); return filename; };
const isParticipant = (message, direction, owner) => String(message[participantField(direction, owner.role)]) === String(owner.id);
const messageView = (message, owner) => ({ id: message._id, type: message.type, call: message.type === "call" ? message.call : undefined, text: message.text, createdAt: message.createdAt, mine: isParticipant(message, "sender", owner), audioUrl: message.type === "audio" ? `/api/elder-messages/audio/${message._id}` : null, durationMs: message.audio?.durationMs, waveform: message.audio?.waveform });

const parseWaveform = (value) => {
  if (typeof value !== "string" || value.length > 1024) return;
  try {
    const levels = JSON.parse(value);
    if (Array.isArray(levels) && levels.length <= 42 && levels.every((level) => Number.isFinite(level) && level >= 0 && level <= 1)) return levels;
  } catch { /* Older clients and malformed metadata can omit the waveform. */ }
};

router.use(protect, loadAccount);
router.get("/connections", async (req, res) => {
  const owner = req.messageOwner;
  const patientFields = "name age language profilePhotoUpdatedAt";
  const careContact = owner.role === "patient" ? "caregiverId" : "patientId";
  const careRows = await CaregiverPatientConnection.find({ status: "accepted", [owner.role === "patient" ? "patientId" : "caregiverId"]: owner.id })
    .populate(careContact, careContact === "caregiverId" ? "name" : patientFields);
  const careRole = careContact === "caregiverId" ? "caregiver" : "patient";
  const contacts = new Map();
  const addContact = (person, role) => {
    if (person) contacts.set(contactKey(role, person._id), {
      id: person._id, role, name: person.name, age: person.age, language: person.language, profilePhotoUpdatedAt: person.profilePhotoUpdatedAt,
    });
  };
  for (const row of careRows) addContact(row[careContact], careRole);
  if (owner.role === "patient") {
    const rows = await ElderConnection.find({ status: "accepted", $or: [{ senderPatientId: owner.id }, { receiverPatientId: owner.id }] })
      .populate("senderPatientId", patientFields).populate("receiverPatientId", patientFields);
    for (const row of rows) {
      const peer = String(row.senderPatientId?._id) === String(owner.id) ? row.receiverPatientId : row.senderPatientId;
      addContact(peer, "patient");
    }
  }
  const ownerSender = `$${participantField("sender", owner.role)}`;
  const recent = contacts.size ? await ElderMessage.aggregate([
    { $match: { $or: [...contacts.values()].flatMap((peer) => threadFilter(owner, peer).$or) } },
    { $sort: { createdAt: -1, _id: -1 } },
    { $group: {
      _id: { $cond: [{ $eq: [ownerSender, owner.id] },
        { patient: "$receiverPatientId", caregiver: "$receiverCaregiverId" },
        { patient: "$senderPatientId", caregiver: "$senderCaregiverId" }] },
      latest: { $first: { type: "$type", call: "$call", text: "$text", createdAt: "$createdAt", durationMs: "$audio.durationMs" } },
    } },
  ]) : [];
  const previews = new Map(recent.map((row) => [
    row._id.caregiver ? contactKey("caregiver", row._id.caregiver) : contactKey("patient", row._id.patient), row.latest,
  ]));
  const connections = [...contacts].map(([key, contact]) => ({ ...contact, id: key, latest: previews.get(key) }));
  connections.sort((a, b) => (b.latest?.createdAt?.valueOf() || 0) - (a.latest?.createdAt?.valueOf() || 0));
  res.json({ success: true, connections });
});
const requirePeer = async (req, res, next) => {
  req.messagePeer = await acceptedPeer(req.messageOwner, req.params.contactId);
  if (!req.messagePeer) return res.status(403).json({ success: false, message: "Messaging requires an accepted connection" });
  next();
};
const sendMessage = async (req, res, content) => {
  const owner = req.messageOwner;
  const peer = req.messagePeer;
  const receiver = peer.role === "caregiver" ? peer.id : (await User.findOne({ role: "patient", patientId: peer.id }).select("_id"))?._id;
  const message = await ElderMessage.create({ ...directionFilter(owner, peer), ...content });
  if (receiver) req.app.get("io")?.to(`user:${receiver}`).emit("elder-message:new", { fromPatientId: contactKey(owner.role, owner.id), messageId:String(message._id) });
  if (receiver && peer.role === "patient") {
    require("../services/androidPush").send([receiver], {kind:"message",id:String(message._id),contact:contactKey(owner.role,owner.id)},86400)
      .catch(()=>console.warn("Message notification unavailable"));
  }
  res.status(201).json({ success: true, message: messageView(message, owner) });
};

router.get("/with/:contactId", requirePeer, async (req, res) => {
  const messages = await ElderMessage.find(threadFilter(req.messageOwner, req.messagePeer)).sort({ createdAt: -1 }).limit(100).lean();
  res.json({ success: true, messages: messages.reverse().map((message) => messageView(message, req.messageOwner)) });
});
router.post("/text/:contactId", requirePeer, async (req, res) => {
  const text = String(req.body?.text || "").trim();
  if (!text) return res.status(400).json({ success: false, message: "Write a message first" });
  if (text.length > 1000) return res.status(400).json({ success: false, message: "Messages can be up to 1000 characters" });
  await sendMessage(req, res, { type: "text", text });
});
router.post("/audio/:contactId", requirePeer, upload.single("audio"), async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: "Audio recording is required" });
  const filename = saveAudio(req.file);
  const duration = Number(req.body.durationMs);
  const durationMs = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const waveform = parseWaveform(req.body.waveform);
  await sendMessage(req, res, { type: "audio", audio: { filename, mimeType: req.file.mimetype, durationMs, waveform } });
});
router.get("/audio/:messageId", async (req, res) => {
  const { messageId } = req.params;
  const owner = req.messageOwner;
  const message = isObjectIdOrHexString(messageId) && await ElderMessage.findOne({ _id: messageId, type: "audio", $or: [
    { [participantField("sender", owner.role)]: owner.id },
    { [participantField("receiver", owner.role)]: owner.id },
  ] });
  if (!message) return res.status(404).json({ success: false, message: "Audio message not found" });
  if (message.senderCaregiverId || message.receiverCaregiverId) {
    const peerRole = owner.role === "patient" ? "caregiver" : "patient";
    const direction = isParticipant(message, "sender", owner) ? "receiver" : "sender";
    const peerId = message[participantField(direction, peerRole)];
    if (!(await acceptedPeer(owner, contactKey(peerRole, peerId)))) {
      return res.status(404).json({ success: false, message: "Audio message not found" });
    }
  }
  const filePath = path.join(audioDirectory, message.audio.filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ success: false, message: "Audio file not found" });
  res.type(message.audio.mimeType); return res.sendFile(filePath);
});
module.exports = router;

const { seal, open, textFor } = require("../services/messageCrypto");
const { legacyAudio } = require("../services/messageMigration");
const express = require("express");
const multer = require("multer");
const { isObjectIdOrHexString } = require("mongoose");
const User = require("../models/User");
const ElderConnection = require("../models/ElderConnection");
const ElderMessage = require("../models/ElderMessage");
const CaregiverPatientConnection = require("../models/CaregiverPatientConnection");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();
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
const isParticipant = (message, direction, owner) => String(message[participantField(direction, owner.role)]) === String(owner.id);
const messageView = (message, owner) => ({ id: message._id, type: message.type, call: message.type === "call" ? message.call : undefined, text: textFor(message), createdAt: message.createdAt, mine: isParticipant(message, "sender", owner), audioUrl: message.type === "audio" ? `/api/elder-messages/audio/${message._id}` : null, durationMs: message.audio?.durationMs, waveform: message.audio?.waveform });

const parseWaveform = (value) => {
  if (typeof value !== "string" || value.length > 1024) return;
  try {
    const levels = JSON.parse(value);
    if (Array.isArray(levels) && levels.length <= 42 && levels.every((level) => Number.isFinite(level) && level >= 0 && level <= 1)) return levels;
  } catch { /* Older clients and malformed metadata can omit the waveform. */ }
};

router.use(protect, loadAccount, (req,res,next) => {
  res.set("Cache-Control", "private, no-store");
  if (!req.app.locals.chatKeyReady) {
    return res.status(503).json({success:false, message:"Secure messaging is temporarily unavailable."});
  }
  next();
});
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
      latest: { $first: {
        _id: "$_id", type: "$type", call: "$call", text: "$text", sealedText: "$sealedText",
        senderPatientId: "$senderPatientId", senderCaregiverId: "$senderCaregiverId",
        receiverPatientId: "$receiverPatientId", receiverCaregiverId: "$receiverCaregiverId",
        createdAt: "$createdAt", durationMs: "$audio.durationMs"
      } },
    } },
  ]) : [];
  const previews = new Map(recent.map((row) => [
    row._id.caregiver ? contactKey("caregiver", row._id.caregiver) : contactKey("patient", row._id.patient),
    { type: row.latest.type, call: row.latest.call, text: textFor(row.latest),
      createdAt: row.latest.createdAt, durationMs: row.latest.durationMs },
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
const sendMessage = async (req, res, content, recording) => {
  const owner = req.messageOwner;
  const peer = req.messagePeer;
  const receiver = peer.role === "caregiver" ? peer.id : (await User.findOne({ role: "patient", patientId: peer.id }).select("_id"))?._id;
  const message = new ElderMessage({ ...directionFilter(owner, peer), ...content });
  if (recording) message.sealedAudio = seal(message, recording);
  await message.save();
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
  if (!req.file.size) return res.sendStatus(400);
  const duration = Number(req.body.durationMs);
  const durationMs = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const waveform = parseWaveform(req.body.waveform);
  await sendMessage(req, res, { type: "audio", audio: { mimeType: req.file.mimetype, durationMs, waveform } }, req.file.buffer);
});
router.get("/audio/:messageId", async (req, res) => {
  const { messageId } = req.params;
  const owner = req.messageOwner;
  const message = isObjectIdOrHexString(messageId) && await ElderMessage.findOne({ _id: messageId, type: "audio", $or: [
    { [participantField("sender", owner.role)]: owner.id },
    { [participantField("receiver", owner.role)]: owner.id },
  ] }).select("+sealedAudio");
  const missing = () => res.status(404).json({success:false,message:"Audio message not found"});
  if (!message) return missing();
  const side = isParticipant(message, "sender", owner) ? "receiver" : "sender";
  const role = message[side+"CaregiverId"] ? "caregiver" : "patient";
  if (!await acceptedPeer(owner, contactKey(role,message[participantField(side,role)]))) return missing();
  const bytes = message.sealedAudio ? open(message, message.sealedAudio) : await legacyAudio(message);
  if (!bytes) return missing();
  res.set("X-Content-Type-Options","nosniff");
  res.type(message.audio.mimeType).send(bytes);
});

router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const uploadError = error instanceof multer.MulterError;
  res.status(uploadError ? 400 : 503).json({success:false, message:uploadError
    ? "Invalid audio upload." : "Secure messaging is temporarily unavailable."});
});
module.exports = router;

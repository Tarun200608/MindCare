const { createCipheriv, createDecipheriv, randomBytes, createHash } = require("node:crypto");

function key() {
  const value = process.env.MESSAGE_ENCRYPTION_KEY;
  if (!/^[a-f0-9]{64}$/i.test(value || "")) {
    throw new Error("MESSAGE_ENCRYPTION_KEY must be 32 random bytes encoded as hex");
  }
  return Buffer.from(value, "hex");
}

// Bind the ciphertext to this message and its two participants.
function context(row) {
  const ids = [row._id, row.senderPatientId, row.senderCaregiverId,
    row.receiverPatientId, row.receiverCaregiverId];
  return Buffer.from(JSON.stringify(["mindcare-chat-v1", row.type, ...ids.map(id => String(id || ""))]));
}

function seal(row, bytes) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), nonce);
  cipher.setAAD(context(row));
  const ciphertext = Buffer.concat([cipher.update(bytes), cipher.final()]);
  return Buffer.concat([Buffer.from([1]), nonce, cipher.getAuthTag(), ciphertext]);
}

function open(row, packet) {
  if (packet.length < 30 || packet[0] !== 1) throw new Error("Invalid encrypted message");
  const cipher = createDecipheriv("aes-256-gcm", key(), packet.subarray(1,13));
  cipher.setAAD(context(row));
  cipher.setAuthTag(packet.subarray(13,29));
  return Buffer.concat([cipher.update(packet.subarray(29)), cipher.final()]);
}

function textFor(row) {
  if (row.type !== "text") return "";
  if (row.sealedText == null) return row.text || ""; // Legacy rows during migration only
  return open(row, Buffer.from(row.sealedText, "base64")).toString("utf8");
}

// Refuse to mix keys when a deployment or developer points at the same database.
async function verifyKey(db) {
  const fingerprint = createHash("sha256").update(key()).digest("hex");
  const keys = db.collection("messageKeyChecks");
  const filter = { _id: "chat-v1" };
  await keys.updateOne(filter, { $setOnInsert: { fingerprint } }, { upsert: true });
  if ((await keys.findOne(filter))?.fingerprint !== fingerprint) {
    throw new Error("MESSAGE_ENCRYPTION_KEY does not match this database");
  }
}

// Pin the first deployment to the provisioned random key. Only its SHA-256
// fingerprint is stored here. The key itself stays in the server environment.
function checkDeploymentKey() {
  const fingerprint = createHash("sha256").update(key()).digest("hex");
  if (fingerprint !== "b252451bf12d402df24c6a7aa0c07fba9c6d51a401deb7bfaf4f2ceb795957cb") {
    throw new Error("MESSAGE_ENCRYPTION_KEY differs from the provisioned MindCare key");
  }
}

module.exports = { checkDeploymentKey, seal, open, textFor, verifyKey };

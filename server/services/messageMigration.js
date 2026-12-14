const fs = require("node:fs/promises");
const path = require("node:path");
const {seal, open, verifyKey} = require("./messageCrypto");
const directory = path.join(__dirname, "..", "uploads", "elder-messages");

async function legacyAudio(row) {
  const file = row.audio?.filename;
  if (!file || !/^[a-f0-9-]{36}\.(webm|ogg|m4a)$/i.test(file)) return null;
  try {
    return await fs.readFile(path.join(directory,file));
  } catch (err) {
    if (err.code === "ENOENT") return null;
    throw err;
  }
}

const legacy = {
  $or: [
    {type:"text", text:{$type:"string", $ne:""}, sealedText:{$exists:false}},
    {type:"audio", "audio.filename":{$type:"string"}, sealedAudio:{$exists:false}}
  ]
};

// Atomic replacement per record. Never overwrite a concurrently migrated row.
async function migrate(collection, readAudio = legacyAudio) {
  const result = {text:0, audio:0, missingAudio:0};
  const cursor = collection.find(legacy, {batchSize:32});
  for await (const row of cursor) {
    const audio = row.type === "audio";
    const bytes = audio ? await readAudio(row) : Buffer.from(row.text);
    if (!bytes?.length) { result.missingAudio++; continue; }
    const encrypted = seal(row, bytes);
    if (!open(row, encrypted).equals(bytes)) throw new Error("Encryption check failed");
    const field = audio ? "sealedAudio" : "sealedText";
    const change = await collection.updateOne(
      {_id:row._id, type:row.type, [field]:{$exists:false}},
      {$set:{[field]:audio ? encrypted : encrypted.toString("base64")},
        $unset:audio ? {"audio.filename":1,text:1} : {text:1}},
      {writeConcern:{w:"majority"}}
    );
    result[row.type] += change.modifiedCount;
  }
  result.remainingText = await collection.countDocuments(legacy.$or[0]);
  return result;
}

async function initializeChat(app, db) {
  await verifyKey(db);
  app.locals.chatKeyReady = true;
  console.log("Chat encryption key verified");
  const messages = db.collection(require("../models/ElderMessage").collection.name);
  const counts = await migrate(messages);
  console.log("Chat encryption migration", counts);
  app.locals.chatMigrated = counts.remainingText === 0;
  // Recheck after the previous instance has drained its in-flight requests.
  setTimeout(async () => {
    try {
      const final = await migrate(messages);
      app.locals.chatMigrated = final.remainingText === 0;
      console.log("Chat encryption recheck", final);
    } catch {
      app.locals.chatMigrated = false;
      console.error("Chat migration recheck failed");
    }
  }, 90000).unref();
}

module.exports = {legacyAudio, migrate, initializeChat};

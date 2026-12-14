const test = require("node:test");
const assert = require("node:assert/strict");
const {randomBytes} = require("node:crypto");
const Message = require("../models/ElderMessage");
const {seal,open,textFor,verifyKey} = require("../services/messageCrypto");
const {migrate} = require("../services/messageMigration");
const key = randomBytes(32).toString("hex");
test.beforeEach(()=>{process.env.MESSAGE_ENCRYPTION_KEY=key;});
const parties = {senderCaregiverId:"a".repeat(24), receiverPatientId:"b".repeat(24)};
const sample = "private \u0c28\u0c2e\u0c38\u0c4d\u0c15\u0c3e\u0c30\u0c02 \u{1f60a}";

test("model writes ciphertext only and authorized thread and preview data round trip",async t=>{
  const row = new Message({...parties,type:"text",text:sample});
  let saved;
  t.mock.method(Message.collection,"insertOne",async doc=>{saved=doc;return {insertedId:doc._id};});
  await row.save();
  assert.equal(saved.text,undefined);
  assert.ok(!JSON.stringify(saved).includes(sample));
  assert.equal(textFor(saved),sample);
  assert.equal(textFor(row),sample);
  assert.equal(textFor({...saved,sealedText:undefined,text:sample}),sample);
  assert.equal(textFor({type:"call"}),"");
  assert.notEqual(seal(row,Buffer.from(sample)).toString("base64"),saved.sealedText);
  assert.throws(()=>textFor({...saved,receiverPatientId:"c".repeat(24)}));
  assert.throws(()=>textFor({...saved,_id:"c".repeat(24)}));
  const packet=Buffer.from(saved.sealedText,"base64");
  packet[packet.length-1]^=1;
  assert.throws(()=>open(row,packet));
  process.env.MESSAGE_ENCRYPTION_KEY=randomBytes(32).toString("hex");
  assert.throws(()=>textFor(saved));
});

test("audio remains binary and is omitted from default history queries",async()=>{
  const recording=randomBytes(8192);
  const row=new Message({...parties,type:"audio",audio:{mimeType:"audio/webm"}});
  row.sealedAudio=seal(row,recording);
  await row.validate();
  assert.ok(!row.sealedAudio.equals(recording));
  const hydrated=Message.hydrate(row.toObject());
  assert.deepEqual(open(hydrated,hydrated.sealedAudio),recording);
  assert.equal(Message.schema.path("sealedAudio").options.select,false);
});

test("missing or malformed keys block plaintext saves and wrong keys cannot initialize",async()=>{
  const checks={};
  const db={collection:()=>({
    updateOne:async (filter,update)=>{checks.fingerprint??=update.$setOnInsert.fingerprint;},
    findOne:async()=>checks
  })};
  await verifyKey(db);
  await verifyKey(db);
  process.env.MESSAGE_ENCRYPTION_KEY=randomBytes(32).toString("hex");
  await assert.rejects(verifyKey(db));
  for (const invalid of ["", "not-a-key", "f".repeat(63)]) {
    process.env.MESSAGE_ENCRYPTION_KEY=invalid;
    await assert.rejects(new Message({...parties,type:"text",text:sample}).validate());
  }
});

test("migration removes legacy content, skips unavailable files and is resumable",async()=>{
  const rows=[{...parties,type:"text",text:sample,_id:"1"},
    {...parties,type:"audio",audio:{filename:"available"},_id:"2"},
    {...parties,type:"audio",audio:{filename:"absent"},_id:"3"}];
  const db={
    find:()=>rows.filter(row=>!(row.sealedText||row.sealedAudio)),
    countDocuments:async()=>rows.filter(row=>row.text).length,
    updateOne:async (filter,update)=>{
      const row=rows.find(r=>r._id===filter._id);
      Object.assign(row,update.$set);
      for(const field of Object.keys(update.$unset)){
        if(field==="audio.filename") delete row.audio.filename;
        else delete row[field];
      }
      return {modifiedCount:1};
    }
  };
  const read=row=>row._id==="2"?Buffer.from(sample):null;
  assert.deepEqual(await migrate(db,read),{text:1,audio:1,missingAudio:1,remainingText:0});
  assert.equal(rows[0].text,undefined);
  assert.equal(textFor(rows[0]),sample);
  assert.equal(open(rows[1],rows[1].sealedAudio).toString(),sample);
  assert.deepEqual(await migrate(db,read),{text:0,audio:0,missingAudio:1,remainingText:0});
});

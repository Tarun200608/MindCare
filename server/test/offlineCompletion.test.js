const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const Reminder = require("../models/Reminder");
const Log = require("../models/ReminderLog");
const User = require("../models/User");

test("offline completion replay uses the original occurrence and patient", async t => {
  const app = express();
  app.use(express.json());
  app.use(require("../routes/reminderRoutes"));
  const server = app.listen(0,"127.0.0.1");
  await new Promise(resolve=>server.once("listening",resolve));
  t.after(()=>server.close());
  let patientId = "one";
  t.mock.method(User,"findById",async()=>({_id:"user",role:"patient",patientId}));
  t.mock.method(Reminder,"findById",async()=>({
    _id:"r",patientId:"one",scheduledTime:"09:00",recurrence:"daily",title:"Reminder"
  }));
  const records = new Map();
  t.mock.method(Log,"findOneAndUpdate",async (query,values,options)=>{
    assert.equal(options.upsert,true);
    assert.equal(query.patientId,"one");
    records.set(JSON.stringify(query),values);
    return values;
  });
  const token = jwt.sign({userId:"user",role:"patient"},require("../config/jwtSecret"));
  const replay = occurrence => fetch("http://127.0.0.1:"+server.address().port+"/r/complete",{
    method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
    body:JSON.stringify({occurrence,scheduledTime:"09:00",completedAt:"2025-01-12T03:31:00Z"})
  });
  assert.equal((await replay("2025-01-12")).status,200);
  assert.equal((await replay("2025-01-12")).status,200);
  assert.equal(records.size,1);
  const [log] = records.values();
  assert.equal(log.scheduledFor.getDate(),12);
  assert.equal(log.scheduledFor.getHours(),9);
  assert.equal(log.completedAt.toISOString(),"2025-01-12T03:31:00.000Z");
  assert.equal((await replay("2025-01-10")).status,400);
  patientId="two";
  assert.equal((await replay("2025-01-12")).status,403);
});

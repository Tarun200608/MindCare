const { test } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const Reminder = require("../models/Reminder");
const User = require("../models/User");

test("patients can create reminders only for themselves", async t => {
  const app = express();
  app.use(express.json());
  app.use("/reminders", require("../routes/reminderRoutes"));
  const server = app.listen(0,"127.0.0.1");
  await new Promise(resolve => server.once("listening",resolve));
  t.after(()=>server.close());
  t.mock.method(User,"findById",async()=>({role:"patient",patientId:"self"}));
  const create=t.mock.method(Reminder,"create",async data=>data);
  const token=jwt.sign({role:"patient",userId:"owner"},require("../config/jwtSecret"));
  const send=patientId=>fetch("http://127.0.0.1:"+server.address().port+"/reminders",{
    method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
    body:JSON.stringify({patientId,createdBy:"other",type:"hydration",title:"Water",scheduledTime:"14:00",recurrence:"daily"})
  });
  assert.equal((await send("other")).status,403);
  const response=await send("self");
  assert.equal(response.status,201);
  assert.equal((await response.json()).reminder.createdBy,"owner");
  assert.equal(create.mock.callCount(),1);
});

const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const ReminderLog = require("../models/ReminderLog");

test("linked caregiver sees lifetime counts separately from recent adherence", async t => {
  const app = express();
  app.use(require("../routes/reminderRoutes"));
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  t.after(() => server.close());
  t.mock.method(require("../models/User"), "findById", async () => ({ _id: "user", role: "caregiver" }));
  t.mock.method(require("../models/CaregiverPatientConnection"), "findOne", async q => q.patientId === "linked" ? {} : null);
  t.mock.method(require("../models/Reminder"), "find", async () => []);
  t.mock.method(ReminderLog, "find", () => ({
    populate() { return this; }, sort() { return this; },
    limit(n) { return Array(n).fill({ status: "completed" }); },
  }));
  t.mock.method(ReminderLog, "countDocuments", async q => {
    assert.equal(q.patientId, "linked");
    return q.status === "completed" ? 42 : 9;
  });
  const token = jwt.sign({ userId: "user", role: "caregiver" }, require("../config/jwtSecret"));
  const get = id => fetch("http://127.0.0.1:" + server.address().port + "/" + id + "/adherence?history=all",
    { headers: { Authorization: "Bearer " + token } });
  assert.equal((await get("other")).status, 403);
  const data = await (await get("linked")).json();
  assert.deepEqual(data.history, { completed: 42, missed: 9 });
  assert.equal(data.adherence.completed, 30);
});

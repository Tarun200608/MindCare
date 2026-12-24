const test = require("node:test");
const assert = require("node:assert/strict");
const { recordMissed, emailMissedReminder } = require("../services/missedReminder");
const { dueOccurrence } = require("../services/reminderScheduler");
const Log = require("../models/ReminderLog");
const Connection = require("../models/CaregiverPatientConnection");
const Patient = require("../models/Patient");
const User = require("../models/User");

const reminder = { _id:"r", patientId:"p", active:true, scheduledTime:"23:58", recurrence:"daily" };
const now = new Date(2026,11,25,0,3);
const due = new Date(2026,11,24,23,58);

test("one alert after five minutes, even across midnight and racing requests", async t => {
  assert.deepEqual(dueOccurrence(reminder, now), due);
  let saved, count = 0;
  const alert = async () => { count++; };
  t.mock.method(Log,"findOne",async () => saved);
  t.mock.method(Log,"create",async data => {
    if (saved) throw Object.assign(new Error(), {code:11000});
    return saved = data;
  });
  await recordMissed(reminder,due,new Date(+now-1),alert);
  assert.equal(count,0);
  const run = () => recordMissed(reminder,due,now,alert);
  await Promise.all([run(),run()]);
  await run();
  assert.equal(count,1);
  saved.status = "completed";
  assert.equal((await run()).log.status,"completed");
  saved = undefined;
  await recordMissed(reminder,due,new Date(+now+3600000),alert);
  assert.equal(count,1);
});

test("email is private, deduplicated and stops retrying after completion", async t => {
  const query = data => ({select:()=>({lean:async()=>data})});
  t.mock.method(Connection,"distinct",async (field,filter)=>{
    assert.deepEqual(filter,{patientId:"p",status:"accepted"});
    return ["a","b","c"];
  });
  t.mock.method(User,"find",()=>query(["a","b","c","a"].map(id=>({_id:id,email:id+"@example.org"}))));
  t.mock.method(Patient,"findById",()=>query({name:"Test"}));
  t.mock.method(Connection,"exists",async q=>q.caregiverId!=="c");
  t.mock.method(User,"exists",async ()=>true);
  let missed = true;
  t.mock.method(Log,"exists",async ()=>missed);
  const recipients = [];
  const mailer = {async sendMail({to,text}) {
    assert.ok(!text.includes("private title"));
    recipients.push(to.address);
    if (to.address==="b@example.org") throw new Error("temporary");
  }};
  await emailMissedReminder({_id:"log",patientId:"p",scheduledFor:due,reminderTitle:"private title"},
    mailer,async()=>{missed=false;});
  assert.deepEqual(recipients.sort(),["a@example.org","b@example.org"]);
});

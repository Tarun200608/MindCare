const { test } = require("node:test");
const assert = require("node:assert/strict");
const nodemailer = require("nodemailer");
const { Types } = require("mongoose");
const Patient = require("../models/Patient");
const User = require("../models/User");
const Connection = require("../models/CaregiverPatientConnection");
const Alert = require("../models/WanderingAlert");
const router = require("../routes/wanderingRoutes");
const { createMailer, notifyCaregivers } = require("../services/wanderingEmail");

const patient = { _id: new Types.ObjectId(), name: "Sample Patient",
  safeZone: { enabled: true, latitude: 0, longitude: 0, radiusMeters: 100 } };
const users = [{ _id: "a", email: "a@example.test" }, { _id: "b", email: "b@example.test" }];
function recipients(t) {
  t.mock.method(Connection, "distinct", async (field, filter) => {
    assert.equal(field, "caregiverId");
    assert.deepEqual(filter, { patientId: patient._id, status: "accepted" });
    return ["a", "b"];
  });
  t.mock.method(User, "find", filter => {
    assert.deepEqual(filter, { _id: { $in: ["a", "b"] }, role: "caregiver" });
    return { select: () => ({ lean: async () => [...users, users[0], {email:"x@example.test,y@example.test"}] }) };
  });
}

test("SMTP configuration is optional and enforces TLS", () => {
  assert.equal(createMailer({}), null);
  const mailer = createMailer({ SMTP_HOST:"smtp.example.test", SMTP_USER:"sender@example.test", SMTP_PASS:"test" });
  assert.equal(mailer.options.requireTLS, true);
  assert.equal(mailer.options.port, 587);
});

test("new incidents send private emails, updates and returns do not", async t => {
  recipients(t);
  const handler = router.stack.find(layer => layer.route?.path === "/:patientId/location").route.stack.at(-1).handle;
  t.mock.method(require("../models/HomeSafety"), "findOne", () => ({select:async()=>null}));
  t.mock.method(require("../services/homeSafety"), "recordFix", async()=>{});
  t.mock.method(User, "findById", () => ({select: async () => ({role:"patient",patientId:patient._id})}));
  t.mock.method(Patient, "findById", () => ({select: async () => patient}));
  let open;
  t.mock.method(Alert.collection, "findOneAndUpdate", async (filter, update, options) => {
    if (!options.upsert) {
      assert.ok(update.$unset.openFor);
      const prior = open;
      open = null;
      return prior ? {...prior, ...update.$set} : null;
    }
    const inserted = !open;
    if (inserted) {
      assert.equal(String(update.$setOnInsert.openFor),String(patient._id));
      open = { _id:new Types.ObjectId(), patientId:patient._id, ...update.$setOnInsert };
    }
    Object.assign(open,update.$set);
    return { value:open, lastErrorObject:inserted ? {upserted:open._id} : {updatedExisting:true} };
  });
  t.mock.method(Alert.prototype,"save",async function(){return this;});
  const sent = [];
  const transport = nodemailer.createTransport({jsonTransport:true});
  const pending = [];
  const mailer = {sendMail(message) {
    const delivery = transport.sendMail(message).then(info => sent.push(JSON.parse(info.message)));
    pending.push(delivery);
    return delivery;
  }};
  async function report(latitude, expected) {
    const req = {user:{userId:"sample"},params:{patientId:String(patient._id)},body:{latitude,longitude:0},
      app:{get:key => key === "wanderingMailer" ? mailer : null}};
    const res = {code:200,status(code){this.code=code;return this;},json(data){this.payload=data;}};
    await handler(req,res);
    await new Promise(resolve => setImmediate(resolve));
    await Promise.all(pending);
    assert.equal(res.code, expected, res.payload.error);
  }
  await report(0,200);
  assert.equal(sent.length,0);
  await report(0.12345,201);
  await report(0.12346,200);
  open.status = "acknowledged";
  await report(0.12347,200);
  await report(0,200);
  assert.deepEqual(sent.map(m => m.to[0].address).sort(),users.map(u => u.email));
  for (const message of sent) {
    assert.equal(message.to.length,1);
    assert.match(message.text,/Sample Patient/);
    assert.match(message.text,/Patient Safety/);
    const link = new URL(message.text.split("\n").find(line => line.startsWith("https://")));
    assert.equal(link.origin + link.pathname, "https://www.google.com/maps/dir/");
    assert.equal(link.searchParams.get("api"), "1");
    assert.equal(link.searchParams.get("destination"), "0.12345,0");
    assert.equal(link.searchParams.has("origin"), false);
    assert.ok(message.html.includes('href="' + link.href.replaceAll("&", "&amp;") + '"'));
    assert.match(message.html, /patient may have moved/);
  }
  await report(0.12345,201);
  assert.equal(sent.length,4);
});

test("temporary failure retries only the failed address while the alert remains open", async t => {
  recipients(t);
  const calls = [];
  const mailer = {sendMail: async ({to}) => {
    calls.push(to.address);
    if (to.address === users[0].email) throw new Error("temporarily unavailable");
  }};
  t.mock.method(Connection,"exists",async () => true);
  t.mock.method(User,"exists",async () => true);
  let checks = 0;
  t.mock.method(Alert,"exists",async () => ++checks === 1);
  await notifyCaregivers(mailer,patient,{lastKnownLocation:{latitude:1,longitude:2,capturedAt:new Date()}},async () => {});
  assert.deepEqual(calls,["a@example.test","b@example.test","a@example.test"]);
});

test("Resend uses one recipient and handles permanent and retryable errors", async () => {
  const env = { RESEND_API_KEY: "test", EMAIL_FROM: "sender@example.test" };
  assert.equal(createMailer({...env, EMAIL_FROM: ""}), null);
  let status = 200;
  const mailer = createMailer(env, async (url, options) => {
    assert.equal(url, "https://api.resend.com/emails");
    assert.equal(options.headers.Authorization, "Bearer test");
    assert.deepEqual(JSON.parse(options.body), {
      from: "MindCare <sender@example.test>", to: ["care@example.test"],
      subject: "Alert", text: "test", html: "<p>test</p>",
    });
    return {ok: status === 200, status};
  });
  const send = () => mailer.sendMail({to:{address:"care@example.test"},subject:"Alert",text:"test",html:"<p>test</p>"});
  await send();
  status = 403;
  await assert.rejects(send(), {permanent:true});
  status = 429;
  await assert.rejects(send(), {permanent:false});
});

const nodemailer = require("nodemailer");
const Connection = require("../models/CaregiverPatientConnection");
const User = require("../models/User");
const WanderingAlert = require("../models/WanderingAlert");

// A single plain mailbox, never a display name or recipient list.
const mailbox = /^[^\s@<>,;:"()\\]+@[^\s@<>,;:"()\\]+\.[^\s@<>,;:"()\\]+$/;

function createMailer(env = process.env, request = globalThis.fetch) {
  const key = env.RESEND_API_KEY?.trim();
  if (key) {
    const sender = env.EMAIL_FROM?.trim();
    if (!sender || !mailbox.test(sender)) return null;
    return {
      async sendMail({ to, subject, text, html }) {
        const response = await request("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
          signal: AbortSignal.timeout(15000),
          body: JSON.stringify({ from: "MindCare <" + sender + ">", to: [to.address], subject, text, html }),
        });
        if (!response.ok) {
          const error = new Error("Resend HTTP " + response.status);
          error.permanent = response.status < 500 && ![408, 409, 429].includes(response.status);
          console.warn(error.message);
          throw error;
        }
      },
    };
  }
  const port = Number(env.SMTP_PORT || 587);
  const from = (env.SMTP_FROM || env.SMTP_USER || "").trim();
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS || !mailbox.test(from)
      || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  return nodemailer.createTransport({
    host: env.SMTP_HOST, port, secure: port === 465, requireTLS: true,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
  }, { from: { name: "MindCare", address: from } });
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms).unref());

async function caregiverRecipients(patientId) {
  const ids = await Connection.distinct("caregiverId", { patientId, status: "accepted" });
  const users = await User.find({ _id: { $in: ids }, role: "caregiver" }).select("email").lean();
  const recipients = new Map();
  for (const user of users) {
    const address = user.email?.trim().toLowerCase();
    if (mailbox.test(address)) recipients.set(address, user._id);
  }
  return recipients;
}

async function notifyCaregivers(mailer, patient, alert, pause = wait) {
  if (!mailer) return;
  const recipients = await caregiverRecipients(patient._id);
  if (!recipients.size) {
    console.warn("Wandering alert has no eligible caregiver email recipients.");
    return;
  }
  const name = patient.name.replace(/[\r\n]+/g, " ").trim();
  const { latitude, longitude, capturedAt } = alert.lastKnownLocation;
  const time = new Date(capturedAt).toUTCString();
  // Leave the origin unset so Maps can use the caregiver's location.
  const directions = new URL("https://www.google.com/maps/dir/");
  directions.searchParams.set("api", "1");
  directions.searchParams.set("destination", [latitude, longitude].join(","));
  const warning = "MindCare received a location report outside the safe zone for " + name + ".";
  const recorded = "Location recorded at " + time + ". The patient may have moved since then.";
  const label = "Get directions to the patient's last reported location";
  const followUp = "Open MindCare and select Patient Safety to check the latest location and alert status.";
  const text = [
    warning, recorded, "", label, directions.href, "", followUp,
  ].join("\n");
  const safeWarning = warning.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const html = [
    '<div style="font:16px/1.5 Arial,sans-serif;color:#162d32">',
    '<h2 style="color:#a12b27">MindCare wandering alert</h2>',
    "<p>" + safeWarning + "</p><p>" + recorded + "</p>",
    '<a href="' + directions.href.replaceAll("&", "&amp;") + '" style="display:inline-block;padding:12px 18px;background:#00634f;color:white;border-radius:8px;text-decoration:none;font-weight:bold">' + label + "</a>",
    "<p>" + followUp + "</p></div>",
  ].join("");

  // Retry only failed mailboxes, while the incident and caregiver connection remain current.
  const results = await Promise.allSettled([...recipients].map(async ([address, caregiverId]) => {
    for (const delay of [0, 15000, 60000]) {
      if (delay) {
        await pause(delay);
        if (!await WanderingAlert.exists({ _id: alert._id, status: { $in: ["active", "acknowledged"] } })
            || !await Connection.exists({ patientId: patient._id, caregiverId, status: "accepted" })
            || !await User.exists({ _id: caregiverId, role: "caregiver", email: address })) return;
      }
      try {
        await mailer.sendMail({
          to: { address }, subject: "MindCare wandering alert: outside safe zone", text, html, priority: "high",
        });
        return;
      } catch (error) {
        if (error.permanent || error.responseCode >= 500 || error.code === "EAUTH" || delay === 60000) throw error;
      }
    }
  }));
  const failures = results.filter(result => result.status === "rejected").length;
  if (failures) console.error("Wandering email delivery failed for %d caregiver(s).", failures);
}

module.exports = { createMailer, notifyCaregivers, caregiverRecipients };

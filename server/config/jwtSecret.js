const { randomBytes } = require("node:crypto");

// A temporary key invalidates local sessions when the process restarts.
if (!process.env.JWT_SECRET && process.env.NODE_ENV === "production") {
  throw new Error("Set JWT_SECRET before starting MindCare in production.");
}
module.exports = process.env.JWT_SECRET || randomBytes(32).toString("hex");

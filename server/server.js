require("dotenv").config();

// Reject an unconfigured Render revision before it can accept traffic.
if (process.env.RENDER === "true") require("./services/messageCrypto").checkDeploymentKey();

const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const { setupSocketServer } = require("./sockets/socketServer");

const app = express();
const { createMailer } = require("./services/wanderingEmail");
const wanderingMailer = createMailer();
app.set("wanderingMailer", wanderingMailer);
if (!wanderingMailer) console.warn("Wandering emails disabled. Configure Resend or SMTP in the server environment.");

const PORT = process.env.PORT || 5000;

// Routes
const patientRoutes = require("./routes/patientRoutes");
const gameRoutes = require("./routes/gameRoutes");
const authRoutes = require("./routes/authRoutes");
const reminderRoutes = require("./routes/reminderRoutes");
const moodRoutes = require("./routes/moodRoutes");
const connectionRoutes = require("./routes/connectionRoutes");
const wanderingRoutes = require("./routes/wanderingRoutes");
const familiarPeopleRoutes = require("./routes/familiarPeopleRoutes");
const cognitiveAnalyticsRoutes = require("./routes/cognitiveAnalyticsRoutes");
const caregiverActionPlanRoutes = require("./routes/caregiverActionPlanRoutes");
const dailyCarePlanRoutes = require("./routes/dailyCarePlanRoutes");
const elderConnectionRoutes = require("./routes/elderConnectionRoutes");
const elderMessageRoutes = require("./routes/elderMessageRoutes");

const {
  startReminderScheduler,
} = require("./services/reminderScheduler");

// Middleware
app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  console.log("REQUEST:", req.method, req.originalUrl);
  next();
});
// Routes
app.use("/api/patients", patientRoutes);
app.use("/api/games", gameRoutes);
console.log(require("./services/androidPush").enabled() ? "Firebase messaging credentials loaded" : "Firebase messaging disabled - check Render secret file");
app.use("/api/push-devices", require("./routes/pushRoutes"));
app.use("/api/auth", authRoutes);
app.use("/api/reminders", reminderRoutes);
app.use("/api/voice-notes", require("./routes/voiceNoteRoutes"));
app.use("/api/moods", moodRoutes);
app.use("/api/connections", connectionRoutes);
app.use("/api/wandering", wanderingRoutes);
app.use("/api/home-safety", require("./routes/homeSafetyRoutes"));
app.use("/api/familiar-people", familiarPeopleRoutes);
app.use("/api/mind-activities", require("./routes/mindActivitiesRoutes"));
app.use("/api/analytics", cognitiveAnalyticsRoutes);
app.use("/api/caregiver-action-plan", caregiverActionPlanRoutes);
app.use("/api/daily-care-plan", dailyCarePlanRoutes);
app.use("/api/elder-connections", elderConnectionRoutes);
app.get("/api/health/chat", (req, res) => {
  res.set("Cache-Control", "no-store");
  const ready = Boolean(app.locals.chatKeyReady && app.locals.chatMigrated &&
    require("mongoose").connection.readyState === 1);
  res.status(ready ? 200 : 503).json({ ready });
});
app.use("/api/elder-messages", elderMessageRoutes);
app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: "API route not found" });
});

app.get("/", (req, res) => {
  res.set("Cache-Control", "no-store");
  if (require("mongoose").connection.readyState !== 1) {
    return res.status(503).json({ message: "Database connection pending" });
  }
  res.json({
    message: "MindCare backend is running",
  });
});

// Create HTTP server
const server = http.createServer(app);

const socketOrigins = new Set(
  [
    process.env.CLIENT_URL || "https://mind-care-lake-rho.vercel.app",
    "http://localhost:5173",
    "http://localhost",
    "capacitor://localhost",
  ].filter(Boolean),
);

const isAllowedSocketOrigin = (origin) => {
  if (!origin || socketOrigins.has(origin)) return true;

  // Permit the LAN Vite address used when testing the PWA on a phone.
  return /^https?:\/\/(?:192\.168|10\.\d+|172\.(?:1[6-9]|2\d|3[0-1]))(?:\.\d{1,3}){2}:\d+$/.test(
    origin,
  );
};

// Create Socket.IO server
const io = new Server(server, {
  cors: {
    origin(origin, callback) {
      callback(isAllowedSocketOrigin(origin) ? null : new Error("Socket origin not allowed"), isAllowedSocketOrigin(origin));
    },
    methods: ["GET", "POST", "PUT", "DELETE"],
  },
});

// IMPORTANT: io must exist BEFORE this line
setupSocketServer(io);

// Database
connectDB().then(() => {
  require("./services/messageMigration").initializeChat(app, require("mongoose").connection.db)
    .catch(() => console.error(app.locals.chatKeyReady
      ? "Chat migration incomplete. Check database availability and retry."
      : "Chat disabled. Check MESSAGE_ENCRYPTION_KEY and database access."));
  startReminderScheduler(io);
  const { checkStale } = require("./services/homeSafety");
  setInterval(() => checkStale(io).catch(() => console.warn("Journey refresh failed")), 15000).unref();
});

// Start server
server.listen(PORT, () => {
  console.log(
    `MindCare server running on http://localhost:${PORT}`,
  );
  console.log("Socket.IO server is ready");
});

app.set("io", io);

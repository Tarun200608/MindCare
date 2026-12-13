const jwt = require("jsonwebtoken");
const { isObjectIdOrHexString } = require("mongoose");
const User = require("../models/User");
const CaregiverPatientConnection = require("../models/CaregiverPatientConnection");
const ElderConnection = require("../models/ElderConnection");
const Patient = require("../models/Patient");

const JWT_SECRET = require("../config/jwtSecret");

const emitPatientEvent = (io, patientId, eventName, payload) => {
  if (!io || !patientId) return;

  io.to(`patient:${patientId}`).emit(eventName, {
    patientId: String(patientId),
    ...payload,
  });
};

const joinCaregiverSocketsToPatient = (io, caregiverId, patientId) => {
  if (!io || !caregiverId || !patientId) return;

  io.in(`user:${caregiverId}`).socketsJoin(`patient:${patientId}`);
};

const acceptedCallPeer = async (user, contactId) => {
  if (typeof contactId !== "string") return null;
  const isCaregiverContact = contactId.startsWith("caregiver-");
  const id = isCaregiverContact ? contactId.slice("caregiver-".length) : contactId;
  if (!isObjectIdOrHexString(id)) return null;

  if (user.role === "caregiver" || isCaregiverContact) {
    if (user.role === "caregiver" && isCaregiverContact) return null;
    const caregiverId = isCaregiverContact ? id : user._id;
    const patientId = isCaregiverContact ? user.patientId : id;
    if (!patientId || !(await CaregiverPatientConnection.exists({ caregiverId, patientId, status: "accepted" }))) return null;
    const account = isCaregiverContact
      ? await User.findOne({ _id: caregiverId, role: "caregiver" }).select("_id")
      : await User.findOne({ patientId, role: "patient" }).select("_id");
    return account?._id;
  }

  if (user.role !== "patient" || !user.patientId || String(user.patientId) === id) return null;
  const connection = await ElderConnection.findOne({
    status: "accepted",
    $or: [
      { senderPatientId: user.patientId, receiverPatientId: id },
      { senderPatientId: id, receiverPatientId: user.patientId },
    ],
  });
  if (!connection) return null;
  return (await User.findOne({ role: "patient", patientId: id }).select("_id"))?._id;
};

const setupSocketServer = (io) => {
  // Authenticate every Socket.IO connection
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        return next(new Error("Authentication required"));
      }

      const decoded = jwt.verify(token, JWT_SECRET);

      const user = await User.findById(decoded.userId).select("-password");

      if (!user || !User.isSupportedRole(user.role)) {
        return next(new Error("User not found"));
      }

      socket.user = user;
      socket.userId = String(user._id);

      next();
    } catch (error) {
      console.error("Socket authentication failed:", error.message);
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", async (socket) => {
    console.log(
      "Authenticated socket connected:",
      socket.id,
      "User:",
      socket.user.email,
      "Role:",
      socket.user.role,
    );

    // Every user gets a private room
    socket.join(`user:${socket.userId}`);

    // Patient joins their own patient room
    if (socket.user.role === "patient" && socket.user.patientId) {
      socket.join(`patient:${socket.user.patientId}`);

      console.log(`Patient joined room: patient:${socket.user.patientId}`);
    }

    // Caregiver joins rooms for all accepted patient connections
    if (socket.user.role === "caregiver") {
      const connections = await CaregiverPatientConnection.find({
        caregiverId: socket.user._id,
        status: "accepted",
      }).select("patientId");

      for (const connection of connections) {
        if (connection.patientId) {
          socket.join(`patient:${connection.patientId}`);

          console.log(`Caregiver joined room: patient:${connection.patientId}`);
        }
      }
    }
    // Re-check the accepted connection for every WebRTC signal.
    const relayElderCall = (eventName) => socket.on(eventName, async (payload = {}, acknowledgement) => {
      try {
        const targetId = await acceptedCallPeer(socket.user, payload?.targetPatientId);
        if (!targetId) {
          acknowledgement?.({ ok: false, message: "Calls require an accepted connection." });
          return;
        }
        const targetRoom = `user:${targetId}`;
        if (!io.sockets.adapter.rooms.get(targetRoom)?.size) {
          acknowledgement?.({ ok: false, message: "The other person is offline." });
          return;
        }
        const user = socket.user;
        const caregiver = user.role === "caregiver";
        const caller = caregiver ? user : await Patient.findById(user.patientId).select("name");
        io.to(targetRoom).emit(eventName, {
          ...payload,
          caller: {
            name: caller?.name || user.name,
            patientId: caregiver ? `caregiver-${user._id}` : String(user.patientId),
          },
        });
        acknowledgement?.({ ok: true });
      } catch (error) {
        console.error(`Elder call ${eventName} failed:`, error.message);
        acknowledgement?.({ ok: false, message: "Unable to send call signal." });
      }
    });

    [
      "elder-call-request",
      "elder-call-accepted",
      "elder-call-rejected",
      "elder-call-offer",
      "elder-call-answer",
      "elder-call-ice-candidate",
      "elder-call-ended",
    ].forEach(relayElderCall);
    socket.on("disconnect", () => {
      console.log("Authenticated socket disconnected:", socket.id);
    });
  });
};

module.exports = {
  setupSocketServer,
  emitPatientEvent,
  joinCaregiverSocketsToPatient,
};

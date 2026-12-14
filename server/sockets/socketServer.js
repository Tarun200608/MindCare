const pending = new Map();
const ElderMessage = require("../models/ElderMessage");

// Use the authenticated caller and the authorized peer, never client-supplied history.
function participant(side, key) {
  return key.startsWith("caregiver-")
    ? { [side + "CaregiverId"]: key.slice("caregiver-".length) }
    : { [side + "PatientId"]: key };
}

async function saveCall(ring, outcome) {
  const {io, from, to, target, invite} = ring;
  const source = invite.caller.patientId;
  await ElderMessage.create({
    ...participant("sender",source), ...participant("receiver",target),
    type:"call", call:{mode:invite.mode,outcome},
  });
  io.to("user:"+from).emit("elder-call:history",{fromPatientId:target});
  io.to("user:"+to).emit("elder-call:history",{fromPatientId:source});
}

function finish(id, outcome="missed") {
  const ring = pending.get(id);
  if (!ring) return;
  pending.delete(id);
  clearTimeout(ring.timer);
  saveCall(ring,outcome).catch(error=>console.error("Could not store call history",error.name));
  if (!ring.notify) return;
  push.send([ring.to], {kind:"cancel",id}, 35).catch(()=>{});
}

const push = require("../services/androidPush");
const jwt = require("jsonwebtoken");
const { isObjectIdOrHexString } = require("mongoose");
const User = require("../models/User");
const CaregiverPatientConnection = require("../models/CaregiverPatientConnection");
const ElderConnection = require("../models/ElderConnection");
const Patient = require("../models/Patient");

const JWT_SECRET = require("../config/jwtSecret");

const emitPatientEvent = (io, patientId, eventName, payload) => {
  if (patientId && (eventName.startsWith("wandering:") || eventName==="reminder:updated"))
    push.patientEvent(patientId,eventName,payload).catch(()=>console.warn("Patient notification unavailable"));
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
    const me = String(socket.user._id);
    socket.on("disconnect", () => {
      for (const [id,r] of pending) if (r.socket === socket.id) finish(id);
    });
    socket.on("elder-call-resume", async (data,ack) => {
      if (typeof ack !== "function") return;
      const r = pending.get(data?.inviteId);
      try {
        if (r && r.to === me &&
          String(await acceptedCallPeer(socket.user,r.invite.caller.patientId)) === r.from &&
          pending.get(data.inviteId) === r && r.invite.expires > Date.now()) {
          return ack({ok:true,invite:r.invite});
        }
      } catch {}
      ack({ok:false});
    });
    // Re-check the accepted connection for every WebRTC signal.
    const relayElderCall = (eventName) => socket.on(eventName, async (payload = {}, acknowledgement) => {
      try {
        const targetId = await acceptedCallPeer(socket.user, payload?.targetPatientId);
        if (!targetId) {
          acknowledgement?.({ ok: false, message: "Calls require an accepted connection." });
          return;
        }
        const targetRoom = `user:${targetId}`;
        const to = String(targetId);
        const online = io.sockets.adapter.rooms.get(targetRoom)?.size;
        const user = socket.user;
        const caregiver = user.role === "caregiver";
        const person = caregiver ? user : await Patient.findById(user.patientId).select("name");
        const caller = {name:person?.name || user.name,patientId:caregiver ? "caregiver-"+me : String(user.patientId)};
        let signal = {...payload,caller};
        if (eventName === "elder-call-request") {
          const target = String(payload.targetPatientId);
          const notify = !target.startsWith("caregiver-");
          if (!socket.connected || [...pending.values()].some(r=>r.to===to || r.from===me))
            return acknowledgement?.({ok:false,message:"Call unavailable."});
          const inviteId = require("node:crypto").randomUUID();
          const expires = Date.now()+30000;
          const mode = payload.mode==="video" ? "video" : "audio";
          signal = {caller,mode,inviteId,expires};
          pending.set(inviteId,{io,target,notify,from:me,to,socket:socket.id,invite:signal,timer:setTimeout(()=>finish(inviteId),30000)});
          const sent = notify && push.send([to],{kind:"call",id:inviteId,mode,expires:String(expires)},30).catch(()=>false);
          if (!online && !await sent) {
            finish(inviteId);
            return acknowledgement?.({ok:false,message:"The other person is offline."});
          }
        } else {
          if (["elder-call-ended","elder-call-accepted","elder-call-rejected"].includes(eventName)) {
            const match = [...pending].find(([,r])=>(r.from===to && r.to===me) ||
              (eventName==="elder-call-ended" && r.from===me && r.to===to));
            if (payload.inviteId && match?.[0]!==payload.inviteId)
              return acknowledgement?.({ok:false,message:"Call expired."});
            if (match) finish(match[0],eventName==="elder-call-accepted" ? "answered" : "missed");
          }
          if (!online) return acknowledgement?.({ok:false,message:"The other person is offline."});
        }
        io.to(targetRoom).emit(eventName,signal);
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

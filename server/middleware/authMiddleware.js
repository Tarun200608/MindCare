const jwt = require("jsonwebtoken");
const User = require("../models/User");
const CaregiverPatientConnection = require("../models/CaregiverPatientConnection");

const JWT_SECRET = require("../config/jwtSecret");

const protect = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, JWT_SECRET);

    if (!User.isSupportedRole(decoded.role)) {
      return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }

    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

const authorizePatient = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!User.isSupportedRole(user.role)) {
      return res.status(403).json({ success: false, message: "You are not authorized to access this patient" });
    }

    req.authorizedRole = user.role;
    const requestedPatientId =
      req.params.patientId || req.params.id || req.body?.patientId;

    if (typeof requestedPatientId !== "string" || !requestedPatientId) {
      return res.status(400).json({
        success: false,
        message: "Patient ID is required",
      });
    }

    // Caregivers can access only patients
    // with an accepted connection.
    // Patients can access only their own patient data.
    if (user.role === "patient") {
      if (
        !user.patientId ||
        String(user.patientId) !== String(requestedPatientId)
      ) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to access this patient",
        });
      }
    }
    if (user.role === "caregiver") {
      const connection = await CaregiverPatientConnection.findOne({
        caregiverId: user._id,
        patientId: requestedPatientId,
        status: "accepted",
      });

      if (!connection) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to access this patient",
        });
      }
    }

    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to verify patient access",
      error: error.message,
    });
  }
};

module.exports = {
  protect,
  authorizePatient,
};

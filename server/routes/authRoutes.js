const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Patient = require("../models/Patient");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

const JWT_SECRET = require("../config/jwtSecret");
function normalizePhone(value = "") {
  if (typeof value !== "string") return null;
  if (!value.trim()) return "";
  const phone = value.replace(/[\s().-]/g, "");
  return /^\+?\d{7,15}$/.test(phone) ? phone : null;
}
const generatePatientCode = () => {
  return `PAT-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
};
// Register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role, patientId } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password and role are required",
      });
    }
    if (!User.isSupportedRole(role)) {
      return res.status(400).json({ success: false, message: "Invalid registration role" });
    }
    const phone = role === "caregiver" ? normalizePhone(req.body.phone) : "";
    if (phone === null) return res.status(400).json({ success: false, message: "Enter a valid phone number" });

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    const existingUser = await User.findOne({
      email: email.toLowerCase(),
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role,
      phone,
      patientId: patientId || null,
      patientCode: role === "patient" ? generatePatientCode() : null,
    });

    const token = jwt.sign(
      {
        userId: user._id,
        role: user.role,
      },
      JWT_SECRET,
      {
        expiresIn: "7d",
      },
    );

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        patientId: user.patientId,
        patientCode:
          role === "patient" && patientId
            ? (await Patient.findById(patientId)).patientCode
            : null,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Registration failed",
      error: error.message,
    });
  }
});

// Login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase(),
    });

    if (!user || !User.isSupportedRole(user.role)) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        userId: user._id,
        role: user.role,
      },
      JWT_SECRET,
      {
        expiresIn: "7d",
      },
    );

    const patient = user.role === "patient" && user.patientId ? await Patient.findById(user.patientId).select("name patientCode profilePhotoUpdatedAt") : null;
    res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: patient?.name || user.name,
        email: user.email,
        role: user.role,
        patientId: user.patientId,
        patientCode: patient?.patientCode || null,
        profilePhotoUpdatedAt: patient?.profilePhotoUpdatedAt || null,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Login failed",
      error: error.message,
    });
  }
});

router.get("/me", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.json({
      success: true,
      user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch user",
      error: error.message,
    });
  }
});

router.put("/me", protect, async (req, res) => {
  const { name, email, phone: submittedPhone } = req.body || {};
  const phone = normalizePhone(submittedPhone);
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || phone === null) {
    return res.status(400).json({ success: false, message: "Enter a name, valid email, and valid phone number if provided" });
  }
  try {
    const user = await User.findOneAndUpdate(
      { _id: req.user.userId, role: "caregiver" },
      { $set: { name: cleanName, email: cleanEmail, phone } },
      { returnDocument: "after", runValidators: true },
    ).select("name email phone");
    if (!user) return res.status(403).json({ success: false, message: "Only caregivers can edit a caregiver profile" });
    return res.json({ success: true, user });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "An account with this email already exists" });
    return res.status(500).json({ success: false, message: "Failed to update profile" });
  }
});

module.exports = router;

const mongoose = require("mongoose");

const supportedRoles = ["patient", "caregiver"];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
    },

    phone: { type: String, default: "", match: /^$|^\+?\d{7,15}$/ },

    role: {
      type: String,
      enum: supportedRoles,
      required: true,
      default: "patient",
    },

    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      default: null,
    },
    // patientCode: {
    //   type: String,
    //   unique: true,
    //   sparse: true,
    //   trim: true,
    // },
  },
  {
    timestamps: true,
  },
);

userSchema.statics.isSupportedRole = (role) => supportedRoles.includes(role);

const User = mongoose.model("User", userSchema);

module.exports = User;

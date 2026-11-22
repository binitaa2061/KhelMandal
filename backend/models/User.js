const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const { isValidEmail } = require("../utils/validators");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
        // Unique and lower case. Used to log in. "sparse" lets older accounts that
    // have no username yet exist without clashing.
    username: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-z][a-z0-9_]{2,19}$/,
        "Username must be 3-20 characters: letters, numbers and underscores, starting with a letter",
      ],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: isValidEmail,
        message: "Invalid email address",
      },
    },
    // Optional. Stored in international format, e.g. +9779812345678.
    // Not verified yet, so it is not used for login or codes.
    phone: {
      type: String,
      trim: true,
      match: [
        /^\+[1-9]\d{6,14}$/,
        "Phone number must be in international format, e.g. +9779812345678",
      ],
    },
    password: {
      type: String,
        required: [
        function () {
          return !this.googleId;
        },
        "Password is required",
      ],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    // Set whenever the password changes, so older login tokens can be rejected
    passwordChangedAt: { type: Date },
    // Set when the person signs in with Google (they may have no password)
    googleId: { type: String, unique: true, sparse: true },
    role: {
      type: String,
      enum: ["player", "owner", "admin"],
      default: "player",
    },
    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
    },
    // Filled in only while the account is suspended
    suspension: {
      reason: { type: String, maxlength: 300 },
      suspendedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      suspendedAt: { type: Date },
    },
  },
  { timestamps: true }
);

// Hash the password before saving, but only if it was set or changed
// Hash the password before saving, but only if it was set or changed
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
  if (!this.isNew) this.passwordChangedAt = new Date();
});

// Compare a plain password with the stored hash
userSchema.methods.comparePassword = function (plainPassword) {
  if (!this.password) return Promise.resolve(false); // Google-only account
  return bcrypt.compare(plainPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
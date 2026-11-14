const mongoose = require("mongoose");

const otpSchema = new mongoose.Schema(
  {
    email: { type: String, required: true },
    purpose: {
      type: String,
      enum: ["signup", "new_device", "password_reset"],
      required: true,
    },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    codeExpiresAt: { type: Date, required: true }, // when the code stops working
    lastSentAt: { type: Date, required: true },
    sentInWindow: { type: Number, default: 1 }, // codes sent in the current hour
    windowStartedAt: { type: Date, required: true },
    purgeAt: { type: Date, required: true }, // MongoDB deletes the record after this
  },
  { timestamps: true }
);

// One record per email and purpose
otpSchema.index({ email: 1, purpose: 1 }, { unique: true });

// Automatic cleanup: the record is kept for the hourly counter, then removed
otpSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("Otp", otpSchema);
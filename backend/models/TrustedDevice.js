const mongoose = require("mongoose");

const trustedDeviceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    tokenHash: { type: String, required: true }, // never the token itself
    label: { type: String, maxlength: 200 }, // e.g. browser name, for a future "my devices" list
    lastUsedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

// A token belongs to exactly one user
trustedDeviceSchema.index({ user: 1, tokenHash: 1 }, { unique: true });

// MongoDB removes expired devices automatically
trustedDeviceSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("TrustedDevice", trustedDeviceSchema);
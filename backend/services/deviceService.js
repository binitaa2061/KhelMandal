const crypto = require("crypto");
const TrustedDevice = require("../models/TrustedDevice");

const DEVICE_TRUST_DAYS = 90;
const MAX_DEVICES_PER_USER = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

// The token is 256 random bits, so a plain SHA-256 hash is enough to store it safely
const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

// True if this token belongs to this user and has not expired.
// Using it also renews the 90 days.
const isTrustedDevice = async (userId, deviceToken) => {
  if (typeof deviceToken !== "string" || !/^[a-f0-9]{64}$/.test(deviceToken)) {
    return false;
  }

  const now = new Date();
  const device = await TrustedDevice.findOneAndUpdate(
    {
      user: userId,
      tokenHash: hashToken(deviceToken),
      expiresAt: { $gt: now },
    },
    {
      $set: {
        lastUsedAt: now,
        expiresAt: new Date(now.getTime() + DEVICE_TRUST_DAYS * DAY_MS),
      },
    }
  );

  return Boolean(device);
};

// Remembers a device and returns the secret token the client must keep
const trustNewDevice = async (userId, userAgent) => {
  const deviceToken = crypto.randomBytes(32).toString("hex");
  const now = new Date();

  await TrustedDevice.create({
    user: userId,
    tokenHash: hashToken(deviceToken),
    label: String(userAgent || "Unknown device").slice(0, 200),
    expiresAt: new Date(now.getTime() + DEVICE_TRUST_DAYS * DAY_MS),
  });

  // Keep only the most recently used devices
  const extra = await TrustedDevice.find({ user: userId })
    .sort({ lastUsedAt: -1 })
    .skip(MAX_DEVICES_PER_USER)
    .select("_id");

  if (extra.length > 0) {
    await TrustedDevice.deleteMany({ _id: { $in: extra.map((d) => d._id) } });
  }

  return deviceToken;
};
// Forgets every remembered device (used after a password reset)
const revokeAllDevices = async (userId) => {
  await TrustedDevice.deleteMany({ user: userId });
};

module.exports = { isTrustedDevice, trustNewDevice, revokeAllDevices };
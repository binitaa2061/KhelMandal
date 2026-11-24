const Booking = require("../models/Booking");

// A booking blocks its time slot when it is confirmed, or when it is waiting
// for payment and its hold has not run out yet.
const blockingFilter = (now = new Date()) => ({
  $or: [
    { status: "confirmed" },
    { status: "pending_payment", holdExpiresAt: { $gt: now } },
  ],
});

// Marks holds that ran out as expired. Safe to call often.
// (Expired holds already stop blocking by themselves; this only keeps the data tidy.)
const expireStaleHolds = () =>
  Booking.updateMany(
    { status: "pending_payment", holdExpiresAt: { $lte: new Date() } },
    { $set: { status: "expired" } }
  );

module.exports = { blockingFilter, expireStaleHolds };
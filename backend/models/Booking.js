const mongoose = require("mongoose");
const { ALL_REASON_CODES } = require("../constants/cancellationReasons");

const bookingSchema = new mongoose.Schema(
  {
    venue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Venue",
      required: true,
    },
    player: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"],
    },
    startTime: {
      type: String, // HH:MM
      required: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, "Start time must be in HH:MM format (e.g. 10:30)"],
    },
    endTime: {
      type: String, // HH:MM
      required: true,
    },
    // Price at the time of booking, so later price changes don't alter old bookings
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    // Details the player typed in the booking popup
    contactName: { type: String, trim: true, maxlength: 60 },
    contactPhone: { type: String, trim: true, maxlength: 15 },
    paymentMethod: {
      type: String,
      enum: ["esewa", "khalti", "bank", "cash"],
    },
    // pending_payment: slot is held until holdExpiresAt, waiting for verified payment
    // expired: the hold ran out before payment was verified
    status: {
      type: String,
      enum: ["pending_payment", "confirmed", "cancelled", "expired"],
      default: "confirmed",
    },
    holdExpiresAt: { type: Date },
    // Pay at turf: set when the owner marks the cash as received
    cashPaidAt: { type: Date },
    cashPaidBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    // Filled in only when a booking is cancelled
    cancellation: {
      cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      cancelledByRole: { type: String, enum: ["player", "owner", "admin"] },
      reason: { type: String, enum: ALL_REASON_CODES },
      note: {
        type: String,
        trim: true,
        maxlength: [300, "Note cannot exceed 300 characters"],
      },
      cancelledAt: { type: Date },
    },
  },
  { timestamps: true }
);

// Speeds up the overlap check. Overlaps are prevented by a transaction
// in the controller, since a unique index cannot detect overlapping ranges.
bookingSchema.index({ venue: 1, date: 1, status: 1 });
// Speeds up finding holds that have run out
bookingSchema.index({ status: 1, holdExpiresAt: 1 });

module.exports = mongoose.model("Booking", bookingSchema);
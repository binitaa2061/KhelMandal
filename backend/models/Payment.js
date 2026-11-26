const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      index: true,
    },
    player: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    method: { type: String, enum: ["esewa", "khalti"], required: true },
    // initiated: sent to the gateway, waiting for the result
    // succeeded: verified by the backend with the gateway
    // superseded: the player switched to another method before paying
    status: {
      type: String,
      enum: ["initiated", "succeeded", "failed", "cancelled", "expired", "superseded"],
      default: "initiated",
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "NPR" },
    // Our own unique id for this attempt (sent to the gateway)
    transactionUuid: { type: String, required: true, unique: true },
    // Khalti: pidx and the payment page link
    gatewayRef: { type: String },
    paymentUrl: { type: String },
    // The gateway's own receipt/transaction number, filled after verification
    gatewayTransactionId: { type: String },
    // The gateway's last reported status word (for support and debugging)
    gatewayStatus: { type: String },
    failureReason: { type: String },
    paidAt: { type: Date },
    verifiedAt: { type: Date },
    lastCheckedAt: { type: Date },
    // Money was received but the slot was no longer free: needs a refund
    refundRequired: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// A booking can have only ONE attempt waiting at a time.
// This also stops double clicks from creating two payments.
paymentSchema.index(
  { booking: 1 },
  { unique: true, partialFilterExpression: { status: "initiated" } }
);

module.exports = mongoose.model("Payment", paymentSchema);
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Venue = require("../models/Venue");
const Payment = require("../models/Payment");
const { blockingFilter } = require("./bookingHolds");
const esewa = require("./esewa");
const khalti = require("./khalti");

// Minimum seconds between two questions to the gateway about the same payment
const RECHECK_SECONDS = 3;

// Asks the gateway what happened and translates the answer into our words:
// succeeded | pending | cancelled | expired | failed
// Only the gateway's own answer, with the right amount, counts as success.
const askGateway = async (payment) => {
  if (payment.method === "esewa") {
    const r = await esewa.checkStatus({
      transactionUuid: payment.transactionUuid,
      amount: payment.amount,
    });
    const base = { gatewayStatus: r.status, gatewayTransactionId: r.refId };
    if (r.status === "COMPLETE") {
      if (r.totalAmount !== undefined && r.totalAmount !== payment.amount) {
        return { ...base, outcome: "failed", reason: "Amount does not match" };
      }
      return { ...base, outcome: "succeeded" };
    }
    if (r.status === "CANCELED") return { ...base, outcome: "cancelled" };
    if (r.status === "FULL_REFUND" || r.status === "PARTIAL_REFUND") {
      return { ...base, outcome: "failed", reason: "Payment was refunded" };
    }
    // PENDING, AMBIGUOUS, NOT_FOUND: no money confirmed (yet)
    return { ...base, outcome: "pending" };
  }

  // Khalti
  if (!payment.gatewayRef) return { outcome: "pending" };
  const r = await khalti.lookup(payment.gatewayRef);
  const base = { gatewayStatus: r.status, gatewayTransactionId: r.transactionId };
  if (r.status === "Completed") {
    if (r.totalAmount !== undefined && r.totalAmount !== payment.amount) {
      return { ...base, outcome: "failed", reason: "Amount does not match" };
    }
    return { ...base, outcome: "succeeded" };
  }
  if (r.status === "User canceled") return { ...base, outcome: "cancelled" };
  if (r.status === "Expired") return { ...base, outcome: "expired" };
  if (r.status === "Refunded" || r.status === "Partially Refunded") {
    return { ...base, outcome: "failed", reason: "Payment was refunded" };
  }
  // Pending, Initiated and anything unknown: wait, never confirm
  return { ...base, outcome: "pending" };
};

// Confirms the booking for a verified payment. Safe to run many times.
// Returns "confirmed" or "slot_lost" (paid, but the time was no longer free).
const confirmBookingForPayment = async (payment) => {
  let result = "confirmed";
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      result = "confirmed";
      const booking = await Booking.findById(payment.booking).session(session);
      if (!booking) {
        result = "slot_lost";
        return;
      }
      if (booking.status === "confirmed") return;

      // Same lock as when booking, so two things cannot take the slot at once
      await Venue.updateOne({ _id: booking.venue }, { $inc: { bookingLock: 1 } }, { session });

      const clash = await Booking.exists({
        _id: { $ne: booking._id },
        venue: booking.venue,
        date: booking.date,
        ...blockingFilter(),
        startTime: { $lt: booking.endTime },
        endTime: { $gt: booking.startTime },
      }).session(session);

      if (clash || booking.status === "cancelled") {
        result = "slot_lost";
        return;
      }

      booking.status = "confirmed";
      booking.holdExpiresAt = undefined;
      booking.paymentMethod = payment.method;
      await booking.save({ session });
    });
  } finally {
    await session.endSession();
  }

  if (result === "slot_lost") {
    await Payment.updateOne({ _id: payment._id }, { $set: { refundRequired: true } });
  }
  return result;
};

// When a payment is cancelled, the booking is cancelled too and the time is free for
// anyone straight away (no waiting for the 10 minutes). Does nothing if another attempt
// for this booking is still waiting or already paid, or if the booking is not unpaid.
const releaseBooking = async (payment) => {
  const other = await Payment.exists({
    booking: payment.booking,
    _id: { $ne: payment._id },
    status: { $in: ["initiated", "succeeded"] },
  });
  if (other) return false;
  const r = await Booking.updateOne(
    { _id: payment.booking, status: "pending_payment" },
    { $set: { status: "cancelled" } }
  );
  return r.modifiedCount > 0;
};

// Re-checks a payment with its gateway and updates our records.
// Returns the fresh payment. Used by the return pages and the status endpoint.
const settlePayment = async (paymentId, { force = false } = {}) => {
  let payment = await Payment.findById(paymentId);
  if (!payment) return null;

  // Already verified earlier: just make sure the booking really is confirmed
  if (payment.status === "succeeded") {
    await confirmBookingForPayment(payment);
    return Payment.findById(paymentId);
  }

  // Don't hammer the gateway if we asked a moment ago
  if (
    !force &&
    payment.lastCheckedAt &&
    Date.now() - payment.lastCheckedAt.getTime() < RECHECK_SECONDS * 1000
  ) {
    return payment;
  }

  let answer;
  try {
    answer = await askGateway(payment);
  } catch {
    // Gateway unreachable: leave everything as it is; the player can check again
    return payment;
  }

  const checked = { gatewayStatus: answer.gatewayStatus, lastCheckedAt: new Date() };

  if (answer.outcome === "succeeded") {
    // Moves to succeeded only once, even if two requests arrive together
    const updated = await Payment.findOneAndUpdate(
      { _id: payment._id, status: { $ne: "succeeded" } },
      {
        $set: {
          ...checked,
          status: "succeeded",
          gatewayTransactionId: answer.gatewayTransactionId || payment.gatewayTransactionId,
          paidAt: new Date(),
          verifiedAt: new Date(),
        },
      },
      { new: true }
    );
    await confirmBookingForPayment(updated || payment);
    return Payment.findById(paymentId);
  }

  if (["cancelled", "expired", "failed"].includes(answer.outcome)) {
    // Only an attempt that is still waiting can be closed this way
    await Payment.updateOne(
      { _id: payment._id, status: "initiated" },
      {
        $set: {
          ...checked,
          status: answer.outcome,
          failureReason: answer.reason,
        },
      }
    );
    if (answer.outcome === "cancelled") await releaseBooking(payment);
    return Payment.findById(paymentId);
  }

  // pending: record that we checked, change nothing else
  await Payment.updateOne({ _id: payment._id }, { $set: checked });
  return Payment.findById(paymentId);
};

module.exports = { askGateway, confirmBookingForPayment, settlePayment, releaseBooking };
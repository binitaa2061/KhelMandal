const crypto = require("crypto");
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Payment = require("../models/Payment");
const { ENABLED_METHODS, ONLINE_METHODS } = require("../constants/payment");
const esewa = require("../utils/esewa");
const khalti = require("../utils/khalti");
const { settlePayment, releaseBooking } = require("../utils/paymentService");

const backendUrl = () =>
  process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`;
const clientUrl = () => process.env.CLIENT_URL || "http://localhost:5173";

// What the website needs in order to send the player to the gateway
const redirectFor = (payment) => {
  if (payment.method === "esewa") {
    const base = `${backendUrl()}/api/payments/esewa`;
    return esewa.buildForm({
      amount: payment.amount,
      transactionUuid: payment.transactionUuid,
      successUrl: `${base}/success`,
      failureUrl: `${base}/failure/${payment._id}`,
    });
  }
  return { url: payment.paymentUrl, fields: null };
};

const respond = (res, status, payment, booking) =>
  res.status(status).json({
    payment: {
      id: payment._id,
      method: payment.method,
      amount: payment.amount,
      status: payment.status,
    },
    holdExpiresAt: booking.holdExpiresAt,
    redirect: redirectFor(payment),
  });

// ---------- Starting a payment ----------

// POST /api/payments/bookings/:bookingId/start   body: { "method": "esewa" | "khalti" } (optional)
const startPayment = async (req, res, next) => {
  try {
    const { bookingId } = req.params;
    if (!mongoose.isValidObjectId(bookingId)) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // Only the player who made the booking can pay for it
    const booking = await Booking.findOne({
      _id: bookingId,
      player: req.user._id,
    }).populate("venue", "name");
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    if (booking.status === "confirmed") {
      return res.status(400).json({ message: "This booking is already confirmed" });
    }
    if (booking.status !== "pending_payment") {
      return res.status(400).json({ message: "This booking is not waiting for payment" });
    }
    if (!booking.holdExpiresAt || booking.holdExpiresAt <= new Date()) {
      return res.status(410).json({
        message: "Your reservation has expired. Please choose the time again.",
      });
    }

    // Method: the one given now, otherwise the one chosen when booking
    const method = (req.body && req.body.method) || booking.paymentMethod;
    if (!ONLINE_METHODS.includes(method) || !ENABLED_METHODS.includes(method)) {
      return res.status(400).json({ message: "Please choose eSewa or Khalti" });
    }
    if (method === "esewa" && !esewa.isConfigured()) {
      return res.status(503).json({ message: "eSewa is not set up yet" });
    }
    if (method === "khalti" && !khalti.isConfigured()) {
      return res.status(503).json({ message: "Khalti is not set up yet" });
    }

    // Double clicks: if an attempt with this method is already waiting, reuse it
    const waiting = await Payment.findOne({ booking: booking._id, status: "initiated" });
    if (waiting && waiting.method === method) {
      if (method === "khalti" && !waiting.paymentUrl) {
        return res.status(409).json({ message: "Payment is being set up, please try again in a moment" });
      }
      return respond(res, 200, waiting, booking);
    }

    // The player switched method: retire the old attempt
    // (if it was actually paid, checking it later still finds the money)
    if (waiting) {
      await Payment.updateOne({ _id: waiting._id, status: "initiated" }, { $set: { status: "superseded" } });
    }

    let payment;
    try {
      payment = await Payment.create({
        booking: booking._id,
        player: req.user._id,
        method,
        amount: booking.price,
        transactionUuid: `km-${crypto.randomUUID()}`,
      });
    } catch (error) {
      // Two requests at the same moment: the database allowed only one
      if (error.code === 11000) {
        const other = await Payment.findOne({ booking: booking._id, status: "initiated" });
        if (other && other.method === method && (method === "esewa" || other.paymentUrl)) {
          return respond(res, 200, other, booking);
        }
        return res.status(409).json({ message: "Payment is being set up, please try again in a moment" });
      }
      throw error;
    }

    if (booking.paymentMethod !== method) {
      booking.paymentMethod = method;
      await booking.save();
    }

    if (method === "khalti") {
      try {
        const started = await khalti.initiate({
          amount: payment.amount,
          transactionUuid: payment.transactionUuid,
          returnUrl: `${backendUrl()}/api/payments/khalti/return`,
          websiteUrl: clientUrl(),
          orderName: `Futsal booking - ${booking.venue ? booking.venue.name : "KhelMandal"}`,
          customer: { name: booking.contactName, phone: booking.contactPhone },
        });
        payment.gatewayRef = started.pidx;
        payment.paymentUrl = started.paymentUrl;
        await payment.save();
      } catch (error) {
        // Free the "one waiting attempt" slot so the player can retry
        payment.status = "failed";
        payment.failureReason = error.message;
        await payment.save();
        return res.status(502).json({ message: "Could not start the Khalti payment. Please try again." });
      }
    }

    return respond(res, 201, payment, booking);
  } catch (error) {
    next(error);
  }
};

// ---------- Coming back from the gateways ----------
// These addresses are opened by the player's browser when the gateway sends them back.
// Nothing in the address is trusted: we ask the gateway directly, then redirect the
// player to the website's result page, which shows what the backend recorded.

const toResultPage = (res, paymentId) =>
  res.redirect(
    paymentId
      ? `${clientUrl()}/player/payment/result?payment=${paymentId}`
      : `${clientUrl()}/player/payment/result?error=invalid`
  );

// GET /api/payments/esewa/success?data=<base64>   (eSewa sends the player here after paying)
const esewaSuccess = async (req, res, next) => {
  try {
    const data = esewa.readReturnData(req.query.data);
    if (!data || data.product_code !== process.env.ESEWA_PRODUCT_CODE) {
      return toResultPage(res, null);
    }
    const payment = await Payment.findOne({
      transactionUuid: data.transaction_uuid,
      method: "esewa",
    });
    if (!payment) return toResultPage(res, null);

    await settlePayment(payment._id, { force: true });
    return toResultPage(res, payment._id);
  } catch (error) {
    next(error);
  }
};

// GET /api/payments/esewa/failure/:paymentId   (eSewa sends the player here if not paid)
const esewaFailure = async (req, res, next) => {
  try {
    const { paymentId } = req.params;
    if (!mongoose.isValidObjectId(paymentId)) return toResultPage(res, null);

    const payment = await settlePayment(paymentId, { force: true });
    if (!payment) return toResultPage(res, null);

    // The player came back without paying and eSewa knows nothing of a payment
    if (
      payment.status === "initiated" &&
      ["NOT_FOUND", "CANCELED"].includes(payment.gatewayStatus)
    ) {
      await Payment.updateOne(
        { _id: payment._id, status: "initiated" },
        { $set: { status: "cancelled" } }
      );
      await releaseBooking(payment);
    }
    return toResultPage(res, payment._id);
  } catch (error) {
    next(error);
  }
};

// GET /api/payments/khalti/return?pidx=...   (Khalti sends the player here)
const khaltiReturn = async (req, res, next) => {
  try {
    const { pidx } = req.query;
    if (typeof pidx !== "string" || pidx.length > 100) return toResultPage(res, null);

    const payment = await Payment.findOne({ gatewayRef: pidx, method: "khalti" });
    if (!payment) return toResultPage(res, null);

    await settlePayment(payment._id, { force: true });
    return toResultPage(res, payment._id);
  } catch (error) {
    next(error);
  }
};

// ---------- Checking and cancelling a payment ----------

// The answer the website needs about one payment (same shape for check and cancel)
const describePayment = async (payment) => {
  const booking = await Booking.findById(payment.booking).populate("venue", "name address");

  const holdActive =
    booking &&
    booking.status === "pending_payment" &&
    booking.holdExpiresAt &&
    booking.holdExpiresAt > new Date();

  return {
    payment: {
      id: payment._id,
      method: payment.method,
      status: payment.status,
      amount: payment.amount,
      currency: payment.currency,
      transactionUuid: payment.transactionUuid,
      gatewayTransactionId: payment.gatewayTransactionId,
      paidAt: payment.paidAt,
      failureReason: payment.failureReason,
      refundRequired: payment.refundRequired,
      createdAt: payment.createdAt,
    },
    booking: booking && {
      id: booking._id,
      status: booking.status,
      date: booking.date,
      startTime: booking.startTime,
      endTime: booking.endTime,
      price: booking.price,
      holdExpiresAt: booking.holdExpiresAt,
      contactName: booking.contactName,
      contactPhone: booking.contactPhone,
      venue: booking.venue,
    },
    // The website uses these instead of guessing
    bookingConfirmed: Boolean(booking && booking.status === "confirmed"),
    canRetry: Boolean(
      holdActive && ["initiated", "failed", "cancelled", "expired", "superseded"].includes(payment.status)
    ),
  };
};

// GET /api/payments/:paymentId   (player: own payment)
// If the payment is still waiting, this asks the gateway again first.
const getPayment = async (req, res, next) => {
  try {
    const { paymentId } = req.params;
    if (!mongoose.isValidObjectId(paymentId)) {
      return res.status(404).json({ message: "Payment not found" });
    }

    let payment = await Payment.findOne({ _id: paymentId, player: req.user._id });
    if (!payment) return res.status(404).json({ message: "Payment not found" });

    const booking = await Booking.findById(payment.booking);

    // Not finished yet? Ask the gateway (this is what rescues interrupted payments)
    const unfinished =
      payment.status !== "succeeded" || (booking && booking.status !== "confirmed");
    if (unfinished && payment.status !== "failed") {
      payment = (await settlePayment(payment._id)) || payment;
    }

    res.status(200).json(await describePayment(payment));
  } catch (error) {
    next(error);
  }
};

// POST /api/payments/:paymentId/cancel   (player: stop a payment that was not completed)
// The gateway is asked first. If the money was actually paid, nothing is cancelled.
const cancelPayment = async (req, res, next) => {
  try {
    const { paymentId } = req.params;
    if (!mongoose.isValidObjectId(paymentId)) {
      return res.status(404).json({ message: "Payment not found" });
    }

    let payment = await Payment.findOne({ _id: paymentId, player: req.user._id });
    if (!payment) return res.status(404).json({ message: "Payment not found" });

    if (payment.status === "initiated") {
      payment = (await settlePayment(payment._id, { force: true })) || payment;
    }
    if (payment.status === "initiated") {
      await Payment.updateOne(
        { _id: payment._id, status: "initiated" },
        { $set: { status: "cancelled", failureReason: "Cancelled by the player" } }
      );
      payment = await Payment.findById(payment._id);
    }
    // A cancelled payment cancels the booking and frees the time for everyone
    if (payment.status === "cancelled") await releaseBooking(payment);
    res.status(200).json(await describePayment(payment));
  } catch (error) {
    next(error);
  }
};

module.exports = { startPayment, esewaSuccess, esewaFailure, khaltiReturn, getPayment, cancelPayment };

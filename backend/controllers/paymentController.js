const crypto = require("crypto");
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Payment = require("../models/Payment");
const { ENABLED_METHODS, ONLINE_METHODS } = require("../constants/payment");
const esewa = require("../utils/esewa");
const khalti = require("../utils/khalti");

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
      successUrl: `${base}/return`,
      failureUrl: `${base}/return`,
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
    const method = req.body.method || booking.paymentMethod;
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

module.exports = { startPayment };
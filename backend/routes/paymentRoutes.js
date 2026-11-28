const express = require("express");
const {
  startPayment,
  esewaSuccess,
  esewaFailure,
  khaltiReturn,
  getPayment,
  cancelPayment,
} = require("../controllers/paymentController");

const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// Player starts (or restarts) a payment for a booking that is being held
router.post("/bookings/:bookingId/start", protect, authorize("player"), startPayment);

// Gateways send the player's browser here (no login token travels with these)
router.get("/esewa/success", esewaSuccess);
router.get("/esewa/failure/:paymentId", esewaFailure);
router.get("/khalti/return", khaltiReturn);

// Player checks one of their own payments (keep this last)
router.get("/:paymentId", protect, authorize("player"), getPayment);
// Player stops a payment they did not complete (e.g. pressed Back on the payment page)
router.post("/:paymentId/cancel", protect, authorize("player"), cancelPayment);

module.exports = router;
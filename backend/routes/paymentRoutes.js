const express = require("express");
const { startPayment } = require("../controllers/paymentController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/bookings/:bookingId/start", protect, authorize("player"), startPayment);

module.exports = router;
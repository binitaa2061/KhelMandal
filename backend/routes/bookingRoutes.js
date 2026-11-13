const express = require("express");
const {
  createBooking,
  getMyBookings,
  cancelBooking,
} = require("../controllers/bookingController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, authorize("player"), createBooking);
router.get("/mine", protect, authorize("player"), getMyBookings);
router.patch("/:id/cancel", protect, authorize("player"), cancelBooking);

module.exports = router;
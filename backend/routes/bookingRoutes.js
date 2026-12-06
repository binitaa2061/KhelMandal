const express = require("express");
const {
  createBooking,
  getMyBookings,
  getUpcomingBookings,
  getOwnerBookings,
  getOwnerSummary,
  cancelBooking,
  getCancellationReasons,
} = require("../controllers/bookingController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get(
  "/cancellation-reasons",
  protect,
  authorize("player", "owner", "admin"),
  getCancellationReasons
);
router.post("/", protect, authorize("player"), createBooking);
router.get("/mine", protect, authorize("player"), getMyBookings);
router.get("/upcoming", protect, authorize("player"), getUpcomingBookings);
router.get("/my-venues", protect, authorize("owner"), getOwnerBookings);
router.get("/owner/summary", protect, authorize("owner"), getOwnerSummary);
router.patch(
  "/:id/cancel",
  protect,
  authorize("player", "owner", "admin"),
  cancelBooking
);

module.exports = router;
const express = require("express");
const {
  getVenuesForReview,
  updateVenueStatus,
  getUsers,
  updateUserStatus,
  getOverview,
} = require("../controllers/adminController");
const { getAllBookings } = require("../controllers/bookingController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// Every route in this file requires a logged-in admin
router.use(protect, authorize("admin"));

router.get("/venues", getVenuesForReview);
router.patch("/venues/:id/status", updateVenueStatus);
router.get("/bookings", getAllBookings);
router.get("/users", getUsers);
router.patch("/users/:id/status", updateUserStatus);
router.get("/overview", getOverview);

module.exports = router;
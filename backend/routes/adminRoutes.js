const express = require("express");
const {
  getVenuesForReview,
  updateVenueStatus,
} = require("../controllers/adminController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// Every route in this file requires a logged-in admin
router.use(protect, authorize("admin"));

router.get("/venues", getVenuesForReview);
router.patch("/venues/:id/status", updateVenueStatus);

module.exports = router;
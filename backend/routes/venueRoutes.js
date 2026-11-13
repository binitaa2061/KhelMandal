const express = require("express");
const {
  createVenue,
  getMyVenues,
  updateVenue,
  deleteVenue,
  getApprovedVenues,
  getVenueById,
} = require("../controllers/venueController");
const { getVenueAvailability } = require("../controllers/bookingController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// Public routes
router.get("/", getApprovedVenues);

// Owner routes. "/mine" must come BEFORE "/:id", or "mine" would be read as an id.
router.get("/mine", protect, authorize("owner"), getMyVenues);

router.get("/:id", getVenueById);
router.get("/:id/availability", getVenueAvailability);

router.post("/", protect, authorize("owner"), createVenue);
router.put("/:id", protect, authorize("owner"), updateVenue);
router.delete("/:id", protect, authorize("owner"), deleteVenue);

module.exports = router;
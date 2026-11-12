const express = require("express");
const { createVenue, getMyVenues } = require("../controllers/venueController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, authorize("owner"), createVenue);
router.get("/mine", protect, authorize("owner"), getMyVenues);

module.exports = router;
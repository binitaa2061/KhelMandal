const express = require("express");
const {
  createVenue,
  getMyVenues,
  updateVenue,
  deleteVenue,
} = require("../controllers/venueController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, authorize("owner"), createVenue);
router.get("/mine", protect, authorize("owner"), getMyVenues);
router.put("/:id", protect, authorize("owner"), updateVenue);
router.delete("/:id", protect, authorize("owner"), deleteVenue);

module.exports = router;
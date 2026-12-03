const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  getFavouriteIds,
  getFavouriteVenues,
  addFavourite,
  removeFavourite,
} = require("../controllers/favouriteController");

const router = express.Router();

// Players only
router.use(protect, authorize("player"));

router.get("/ids", getFavouriteIds);
router.get("/", getFavouriteVenues);
router.post("/:venueId", addFavourite);
router.delete("/:venueId", removeFavourite);

module.exports = router;
const mongoose = require("mongoose");
const Favourite = require("../models/Favourite");
const Venue = require("../models/Venue");
const { getSuspendedOwnerIds } = require("../utils/venueVisibility");

const playerId = (req) => req.user._id || req.user.id;

// Same rule as the public turf list: approved turf, owner not suspended.
async function visibleVenueFilter() {
  return { status: "approved", owner: { $nin: await getSuspendedOwnerIds() } };
}

// GET /api/favourites/ids  -> { ids: ["venueId", ...] }
const getFavouriteIds = async (req, res) => {
  try {
    const rows = await Favourite.find({ player: playerId(req) }).select("venue -_id");
    res.json({ ids: rows.map((r) => String(r.venue)) });
  } catch (err) {
    res.status(500).json({ message: "Could not load your favourites." });
  }
};

// GET /api/favourites  -> { venues: [...] } newest favourite first
const getFavouriteVenues = async (req, res) => {
  try {
    const rows = await Favourite.find({ player: playerId(req) }).sort({ createdAt: -1 });
    const ids = rows.map((r) => r.venue);
    const venues = await Venue.find({ _id: { $in: ids }, ...(await visibleVenueFilter()) });

    // keep "newest favourite first" order
    const byId = new Map(venues.map((v) => [String(v._id), v]));
    const ordered = ids.map((id) => byId.get(String(id))).filter(Boolean);
    res.json({ venues: ordered });
  } catch (err) {
    res.status(500).json({ message: "Could not load your favourite turfs." });
  }
};

// POST /api/favourites/:venueId
const addFavourite = async (req, res) => {
  try {
    const { venueId } = req.params;
    if (!mongoose.isValidObjectId(venueId)) {
      return res.status(400).json({ message: "Invalid turf." });
    }
    const venue = await Venue.findOne({ _id: venueId, ...(await visibleVenueFilter()) });
    if (!venue) return res.status(404).json({ message: "This turf is not available." });

    // upsert = safe if the player taps the heart twice quickly
    await Favourite.updateOne(
      { player: playerId(req), venue: venue._id },
      { $setOnInsert: { player: playerId(req), venue: venue._id } },
      { upsert: true }
    );
    res.status(201).json({ saved: true, venueId: String(venue._id) });
  } catch (err) {
    res.status(500).json({ message: "Could not save this turf." });
  }
};

// DELETE /api/favourites/:venueId
const removeFavourite = async (req, res) => {
  try {
    const { venueId } = req.params;
    if (!mongoose.isValidObjectId(venueId)) {
      return res.status(400).json({ message: "Invalid turf." });
    }
    await Favourite.deleteOne({ player: playerId(req), venue: venueId });
    res.json({ saved: false, venueId });
  } catch (err) {
    res.status(500).json({ message: "Could not remove this turf." });
  }
};

module.exports = { getFavouriteIds, getFavouriteVenues, addFavourite, removeFavourite };
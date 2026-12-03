const mongoose = require("mongoose");

const favouriteSchema = new mongoose.Schema(
  {
    player: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    venue: { type: mongoose.Schema.Types.ObjectId, ref: "Venue", required: true },
  },
  { timestamps: true }
);

// A player can save a given turf only once.
favouriteSchema.index({ player: 1, venue: 1 }, { unique: true });

module.exports = mongoose.model("Favourite", favouriteSchema);
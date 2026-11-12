const mongoose = require("mongoose");
const Venue = require("../models/Venue");

const venueStatuses = ["pending", "approved", "rejected"];

// GET /api/admin/venues?status=pending (default: pending)
const getVenuesForReview = async (req, res, next) => {
  try {
    const status = req.query.status || "pending";

    if (typeof status !== "string" || !venueStatuses.includes(status)) {
      return res.status(400).json({
        message: "Status must be one of: pending, approved, rejected",
      });
    }

    const venues = await Venue.find({ status })
      .populate("owner", "name email")
      .sort({ createdAt: 1 });

    res.status(200).json({ count: venues.length, venues });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/venues/:id/status  body: { "status": "approved" | "rejected" }
const updateVenueStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (status !== "approved" && status !== "rejected") {
      return res
        .status(400)
        .json({ message: "Status must be either 'approved' or 'rejected'" });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Venue not found" });
    }

    const venue = await Venue.findById(req.params.id);
    if (!venue) {
      return res.status(404).json({ message: "Venue not found" });
    }

    venue.status = status;
    await venue.save();

    res.status(200).json({ message: `Venue ${status}`, venue });
  } catch (error) {
    next(error);
  }
};

module.exports = { getVenuesForReview, updateVenueStatus };
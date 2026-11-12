const Venue = require("../models/Venue");

const createVenue = async (req, res, next) => {
  try {
    // Pick only the fields clients are allowed to set.
    // owner and status are never taken from the request body.
    const {
      name,
      description,
      address,
      location,
      pricePerHour,
      openingTime,
      closingTime,
    } = req.body;

    if (typeof name !== "string" || typeof address !== "string") {
      return res.status(400).json({ message: "Name and address are required" });
    }

    if (!location || typeof location !== "object") {
      return res
        .status(400)
        .json({ message: "Location with lat and lng is required" });
    }

    // HH:MM strings compare correctly as text within the same day
    if (
      typeof openingTime === "string" &&
      typeof closingTime === "string" &&
      closingTime <= openingTime
    ) {
      return res
        .status(400)
        .json({ message: "Closing time must be after opening time" });
    }

    const venue = await Venue.create({
      owner: req.user._id,
      name,
      description,
      address,
      location: { lat: location.lat, lng: location.lng },
      pricePerHour,
      openingTime,
      closingTime,
    });

    res.status(201).json({ message: "Venue created", venue });
  } catch (error) {
    if (error.name === "ValidationError") {
      const message = Object.values(error.errors)
        .map((e) => e.message)
        .join(", ");
      return res.status(400).json({ message });
    }
    next(error);
  }
};

const getMyVenues = async (req, res, next) => {
  try {
    const venues = await Venue.find({ owner: req.user._id }).sort({
      createdAt: -1,
    });
    res.status(200).json({ count: venues.length, venues });
  } catch (error) {
    next(error);
  }
};

module.exports = { createVenue, getMyVenues };
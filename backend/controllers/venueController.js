const mongoose = require("mongoose");
const Venue = require("../models/Venue");
const Booking = require("../models/Booking");
const { getNow } = require("./bookingController");
const { getSuspendedOwnerIds } = require("../utils/venueVisibility");

// Thrown inside the closing transaction when upcoming bookings exist
class UpcomingBookingsError extends Error {
  constructor(count) {
    super("Upcoming bookings exist");
    this.count = count;
  }
}

// Fields an owner may change. owner and status are never editable here.
const updatableFields = [
  "name",
  "description",
  "address",
  "pricePerHour",
  "openingTime",
  "closingTime",
];

// Finds a venue and checks that the logged-in user owns it.
// Sends the error response itself and returns null if something is wrong.
const findOwnedVenue = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: "Venue not found" });
    return null;
  }

  const venue = await Venue.findById(req.params.id);
  if (!venue || venue.status === "closed") {
    res.status(404).json({ message: "Venue not found" });
    return null;
  }

  if (!venue.owner.equals(req.user._id)) {
    res.status(403).json({ message: "You do not own this venue" });
    return null;
  }

  return venue;
};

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
    const venues = await Venue.find({
      owner: req.user._id,
      status: { $ne: "closed" },
    }).sort({
      createdAt: -1,
    });
    res.status(200).json({ count: venues.length, venues });
  } catch (error) {
    next(error);
  }
};

const updateVenue = async (req, res, next) => {
  try {
    const venue = await findOwnedVenue(req, res);
    if (!venue) return;

    // Apply only whitelisted fields that were actually sent
    for (const field of updatableFields) {
      if (req.body[field] !== undefined) {
        venue[field] = req.body[field];
      }
    }

    const { location } = req.body;
    if (location !== undefined) {
      if (typeof location !== "object" || location === null) {
        return res
          .status(400)
          .json({ message: "Location must be an object with lat and lng" });
      }
      if (location.lat !== undefined) venue.location.lat = location.lat;
      if (location.lng !== undefined) venue.location.lng = location.lng;
    }

    // Check field formats first, then the opening/closing relationship
    await venue.validate();

    if (venue.closingTime <= venue.openingTime) {
      return res
        .status(400)
        .json({ message: "Closing time must be after opening time" });
    }

    await venue.save();
    res.status(200).json({ message: "Venue updated", venue });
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

const deleteVenue = async (req, res, next) => {
  let session;

  try {
    const venue = await findOwnedVenue(req, res);
    if (!venue) return;

    const now = getNow();
    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      // Same lock that bookings use, so a booking cannot slip in while we close
      await Venue.updateOne(
        { _id: venue._id },
        { $inc: { bookingLock: 1 } },
        { session }
      );

      // Upcoming = later date, or later today
      const upcoming = await Booking.countDocuments({
        venue: venue._id,
        status: "confirmed",
        $or: [
          { date: { $gt: now.date } },
          { date: now.date, startTime: { $gt: now.time } },
        ],
      }).session(session);

      if (upcoming > 0) throw new UpcomingBookingsError(upcoming);

      // Closed, not erased: past bookings keep their venue details in history
      await Venue.updateOne(
        { _id: venue._id },
        { $set: { status: "closed" } },
        { session }
      );
    });

    res.status(200).json({ message: "Venue closed" });
  } catch (error) {
    if (error instanceof UpcomingBookingsError) {
      return res.status(409).json({
        message: `This venue has ${error.count} upcoming booking(s). Cancel them first, then close the venue.`,
        upcomingBookings: error.count,
      });
    }
    next(error);
  } finally {
    if (session) await session.endSession();
  }
};
// Escape special characters so user input is treated as plain text in a search
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/venues?page=1&limit=10&search=arena  (public, approved venues only)
const getApprovedVenues = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

    const suspendedOwners = await getSuspendedOwnerIds();
    const filter = { status: "approved", owner: { $nin: suspendedOwners } };

    const { search } = req.query;
    if (search !== undefined) {
      if (typeof search !== "string") {
        return res.status(400).json({ message: "Search must be text" });
      }
      const term = search.trim().slice(0, 50);
      if (term) {
        const pattern = new RegExp(escapeRegex(term), "i");
        filter.$or = [{ name: pattern }, { address: pattern }];
      }
    }

    const [venues, total] = await Promise.all([
      Venue.find(filter)
        .select("-owner -__v")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Venue.countDocuments(filter),
    ]);

    res.status(200).json({
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      venues,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/venues/:id  (public, approved venues only)
const getVenueById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Venue not found" });
    }

        const suspendedOwners = await getSuspendedOwnerIds();

    const venue = await Venue.findOne({
      _id: req.params.id,
      status: "approved",
      owner: { $nin: suspendedOwners },
    }).select("-owner -__v");
    
    if (!venue) {
      return res.status(404).json({ message: "Venue not found" });
    }

    res.status(200).json({ venue });
  } catch (error) {
    next(error);
  }
};

module.exports = { createVenue, getMyVenues, updateVenue, deleteVenue, getApprovedVenues, getVenueById };
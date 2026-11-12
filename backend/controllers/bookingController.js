const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Venue = require("../models/Venue");

const APP_TIMEZONE = "Asia/Kathmandu";

// Booking length rules (in minutes). Change these to adjust the rules.
const DEFAULT_BOOKING_MINUTES = 60;
const MIN_BOOKING_MINUTES = 60;
const MAX_BOOKING_MINUTES = 240;
const BOOKING_STEP_MINUTES = 30;
const MAX_ADVANCE_DAYS = 14;

// Thrown inside the transaction when the requested time is taken
class SlotTakenError extends Error {}

// Current date and time in the app's timezone (not the server's)
const getNow = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const get = (type) => parts.find((p) => p.type === type).value;
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
};

// True only for real calendar dates in YYYY-MM-DD form
const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
};

// Adds days to a YYYY-MM-DD date and returns a YYYY-MM-DD date
const addDays = (dateString, days) => {
  const d = new Date(`${dateString}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const toMinutes = (time) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

const toTime = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(
    minutes % 60
  ).padStart(2, "0")}`;

const createBooking = async (req, res, next) => {
  let session;

  try {
    const { venueId, date, startTime } = req.body;
    const durationMinutes =
      req.body.durationMinutes === undefined
        ? DEFAULT_BOOKING_MINUTES
        : req.body.durationMinutes;

    if (
      typeof venueId !== "string" ||
      typeof date !== "string" ||
      typeof startTime !== "string"
    ) {
      return res
        .status(400)
        .json({ message: "venueId, date and startTime are required" });
    }

    if (!isValidDate(date)) {
      return res
        .status(400)
        .json({ message: "Date must be a valid date in YYYY-MM-DD format" });
    }

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
      return res
        .status(400)
        .json({ message: "Start time must be in HH:MM format, e.g. 10:30" });
    }

    if (
      !Number.isInteger(durationMinutes) ||
      durationMinutes < MIN_BOOKING_MINUTES ||
      durationMinutes > MAX_BOOKING_MINUTES ||
      durationMinutes % BOOKING_STEP_MINUTES !== 0
    ) {
      return res.status(400).json({
        message: `Duration must be ${MIN_BOOKING_MINUTES} to ${MAX_BOOKING_MINUTES} minutes, in steps of ${BOOKING_STEP_MINUTES}`,
      });
    }

    if (!mongoose.isValidObjectId(venueId)) {
      return res.status(404).json({ message: "Venue not found" });
    }

    // Only approved venues can be booked
    const venue = await Venue.findOne({ _id: venueId, status: "approved" });
    if (!venue) {
      return res.status(404).json({ message: "Venue not found" });
    }

    const endTime = toTime(toMinutes(startTime) + durationMinutes);

    // The whole booking must fall inside this venue's opening hours
    if (startTime < venue.openingTime || endTime > venue.closingTime) {
      return res.status(400).json({
        message: `This venue is open from ${venue.openingTime} to ${venue.closingTime}`,
      });
    }

       // No bookings in the past, and none beyond the booking window
    const now = getNow();
    if (date < now.date || (date === now.date && startTime <= now.time)) {
      return res
        .status(400)
        .json({ message: "You cannot book a time in the past" });
    }

    const lastBookableDate = addDays(now.date, MAX_ADVANCE_DAYS);
    if (date > lastBookableDate) {
      return res.status(400).json({
        message: `Bookings can be made up to ${MAX_ADVANCE_DAYS} days ahead (until ${lastBookableDate})`,
      });
    }
    
    const price =
      Math.round(venue.pricePerHour * (durationMinutes / 60) * 100) / 100;

    let booking;
    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      // Touch the venue so simultaneous bookings for it conflict.
      // MongoDB makes one transaction retry, and the retry sees the winner's booking.
      await Venue.updateOne(
        { _id: venue._id },
        { $inc: { bookingLock: 1 } },
        { session }
      );

      // Overlap rule: an existing booking starts before the new one ends
      // AND ends after the new one starts
      const clash = await Booking.exists({
        venue: venue._id,
        date,
        status: "confirmed",
        startTime: { $lt: endTime },
        endTime: { $gt: startTime },
      }).session(session);

      if (clash) throw new SlotTakenError();

      const created = await Booking.create(
        [
          {
            venue: venue._id,
            player: req.user._id,
            date,
            startTime,
            endTime,
            price,
          },
        ],
        { session }
      );
      booking = created[0];
    });

    res.status(201).json({ message: "Booking confirmed", booking });
  } catch (error) {
    if (error instanceof SlotTakenError) {
      return res.status(409).json({
        message: "This time overlaps with an existing booking",
      });
    }
    if (error.name === "ValidationError") {
      const message = Object.values(error.errors)
        .map((e) => e.message)
        .join(", ");
      return res.status(400).json({ message });
    }
    next(error);
  } finally {
    if (session) await session.endSession();
  }
};

const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ player: req.user._id })
      .populate("venue", "name address")
      .sort({ date: -1, startTime: -1 });

    res.status(200).json({ count: bookings.length, bookings });
  } catch (error) {
    next(error);
  }
};

module.exports = { createBooking, getMyBookings };
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Venue = require("../models/Venue");
const Payment = require("../models/Payment");
const Notification = require("../models/Notification");
const { CANCELLATION_REASONS } = require("../constants/cancellationReasons");

const APP_TIMEZONE = "Asia/Kathmandu";
const { getSuspendedOwnerIds } = require("../utils/venueVisibility");
const {
  HOLD_MINUTES,
  PAYMENT_METHODS,
  ENABLED_METHODS,
  ONLINE_METHODS,
  buildBreakdown,
} = require("../constants/payment");
const { blockingFilter, expireStaleHolds } = require("../utils/bookingHolds");
const {
  validateContactName,
  validateNepalPhone,
} = require("../utils/contactRules");

// Booking length rules (in minutes). Change these to adjust the rules.
const DEFAULT_BOOKING_MINUTES = 60;
const MIN_BOOKING_MINUTES = 60;
const MAX_BOOKING_MINUTES = 240;
const BOOKING_STEP_MINUTES = 30;

// How far ahead players can book (in days, counted from today)
const MAX_ADVANCE_DAYS = 14;

// Thrown inside the transaction when the requested time is taken
class SlotTakenError extends Error {}

// Thrown inside the transaction when the venue was closed or hidden meanwhile
class VenueUnavailableError extends Error {}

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

// A player can cancel a confirmed booking until this many minutes before it starts
const CANCEL_CUTOFF_MINUTES = 90;

// Minutes from now until a booking starts / ends (negative once it has passed).
// Kathmandu is always UTC+05:45, so the offset can be written into the date text.
const minutesUntil = (date, time) =>
  (Date.parse(`${date}T${time}:00+05:45`) - Date.now()) / 60000;

// The tabs of "My Bookings" and "History". Each returns the filter for that tab.
// (A cash booking counts as unpaid until the owner side can mark it paid.)
const bookingView = (view) => {
  const now = getNow();
  const notStarted = {
    status: "confirmed",
    $or: [{ date: { $gt: now.date } }, { date: now.date, startTime: { $gt: now.time } }],
  };
  const ended = {
    status: "confirmed",
    $or: [{ date: { $lt: now.date } }, { date: now.date, endTime: { $lte: now.time } }],
  };
  const reserved = { status: "pending_payment", holdExpiresAt: { $gt: new Date() } };
  const cashUnpaid = { status: "confirmed", paymentMethod: "cash", cashPaidAt: null };
  const cancelled = { status: { $in: ["cancelled", "expired"] } };
  const noRefundsYet = { _id: { $in: [] } }; // refunds are built later

  switch (view) {
    case "active":    return { or: [notStarted, reserved, cashUnpaid], asc: true };   // My Bookings > All
    case "upcoming":  return { or: [notStarted], asc: true };                          // Upcoming games
    case "awaiting":  return { or: [reserved, cashUnpaid], asc: true };               // Awaiting Payment
    case "history":   return { or: [ended, cancelled, noRefundsYet], asc: false };    // History > All
    case "completed": return { or: [ended], asc: false };
    case "cancelled": return { or: [cancelled], asc: false };
    case "refunded":  return { or: [noRefundsYet], asc: false };
    default:          return null;
  }
};

// The tabs of the owner's "Bookings" page (bookings at the owner's own turfs).
const ownerBookingView = (view) => {
  const now = getNow();
  const notStarted = {
    status: "confirmed",
    $or: [{ date: { $gt: now.date } }, { date: now.date, startTime: { $gt: now.time } }],
  };
  const ended = {
    status: "confirmed",
    $or: [{ date: { $lt: now.date } }, { date: now.date, endTime: { $lte: now.time } }],
  };
  const todayOnly = { status: "confirmed", date: now.date };
  const cashUnpaid = { status: "confirmed", paymentMethod: "cash", cashPaidAt: null };
  const cancelled = { status: "cancelled" };

  switch (view) {
    case "upcoming":  return { or: [notStarted], asc: true };
    case "today":     return { or: [todayOnly], asc: true };
    case "awaiting":  return { or: [cashUnpaid], asc: true };   // cash not marked paid yet
    case "completed": return { or: [ended], asc: false };
    case "cancelled": return { or: [cancelled], asc: false };
    case "all":       return { or: [{ status: "confirmed" }, cancelled], asc: false };
    default:          return null;
  }
};

// ---------- Creating bookings ----------

const createBooking = async (req, res, next) => {
  let session;

  try {
    const { venueId, date, startTime, paymentMethod } = req.body;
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
    // Contact details and payment method chosen in the booking popups
    const contactName = validateContactName(req.body.contactName);
    if (contactName.error) {
      return res.status(400).json({ message: contactName.error });
    }
    const contactPhone = validateNepalPhone(req.body.contactPhone);
    if (contactPhone.error) {
      return res.status(400).json({ message: contactPhone.error });
    }

    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({ message: "Please choose a payment method" });
    }
    if (!ENABLED_METHODS.includes(paymentMethod)) {
      return res
        .status(400)
        .json({ message: "This payment method is not available yet" });
    }

    if (!mongoose.isValidObjectId(venueId)) {
      return res.status(404).json({ message: "Venue not found" });
    }

    // Only approved venues can be booked
    const suspendedOwners = await getSuspendedOwnerIds();
    const venue = await Venue.findOne({
      _id: venueId,
      status: "approved",
      owner: { $nin: suspendedOwners },
    });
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

    const breakdown = buildBreakdown(venue.pricePerHour, durationMinutes);
    const price = breakdown.total;

    // Tidy up holds that ran out (they no longer block slots anyway)
    await expireStaleHolds();

    let booking;
    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      // Touch the venue so simultaneous bookings for it conflict.
      // MongoDB makes one transaction retry, and the retry sees the winner's booking.
      // Touch the venue so simultaneous bookings for it conflict, and check it is
      // still open for booking at this exact moment
      const stillOpen = await Venue.findOneAndUpdate(
        { _id: venue._id, status: "approved" },
        { $inc: { bookingLock: 1 } },
        { session }
      );
      if (!stillOpen) throw new VenueUnavailableError();

      // Overlap rule: an existing booking starts before the new one ends
      // AND ends after the new one starts
      const clash = await Booking.exists({
        venue: venue._id,
        date,
        ...blockingFilter(),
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
            contactName: contactName.value,
            contactPhone: contactPhone.value,
            paymentMethod,
            // Online payments: not confirmed until the backend verifies the payment.
            // Pay at turf: confirmed now, with no hold
            status: ONLINE_METHODS.includes(paymentMethod)
              ? "pending_payment"
              : "confirmed",
            holdExpiresAt: ONLINE_METHODS.includes(paymentMethod)
              ? new Date(Date.now() + HOLD_MINUTES * 60 * 1000)
              : undefined,
          },
        ],
        { session }
      );
      booking = created[0];
    });

    res.status(201).json({
      message: ONLINE_METHODS.includes(paymentMethod)
        ? `Slot reserved for ${HOLD_MINUTES} minutes. Complete the payment to confirm your booking.`
        : "Booking confirmed. Pay at the turf when you arrive.",
      booking,
      breakdown,
      holdMinutes: HOLD_MINUTES,
    });

  } catch (error) {
    if (error instanceof SlotTakenError) {
      return res.status(409).json({
        message: "This time slot has just been taken. Please choose another time.",
      });
    }

    if (error instanceof VenueUnavailableError) {
      return res.status(404).json({ message: "Venue not found" });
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

// ---------- Availability ----------

// GET /api/venues/:id/availability?date=YYYY-MM-DD  (public)
const getVenueAvailability = async (req, res, next) => {
  try {
    const { date } = req.query;

    if (typeof date !== "string" || !isValidDate(date)) {
      return res.status(400).json({
        message: "A valid date query parameter (YYYY-MM-DD) is required",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Venue not found" });
    }

    const suspendedOwners = await getSuspendedOwnerIds();

    const venue = await Venue.findOne({
      _id: req.params.id,
      status: "approved",
      owner: { $nin: suspendedOwners },
    }).select("name openingTime closingTime pricePerHour");

    if (!venue) {
      return res.status(404).json({ message: "Venue not found" });
    }

    // Only dates players are allowed to book
    const now = getNow();
    const lastBookableDate = addDays(now.date, MAX_ADVANCE_DAYS);
    if (date < now.date || date > lastBookableDate) {
      return res.status(400).json({
        message: `Date must be between ${now.date} and ${lastBookableDate}`,
      });
    }

    // Public response: times only, never who booked
    const bookings = await Booking.find({
      venue: venue._id,
      date,
      ...blockingFilter(),
    })
      .select("startTime endTime status -_id")
      .sort({ startTime: 1 });

    // Work out the free ranges between bookings
    const closing = toMinutes(venue.closingTime);
    let cursor = toMinutes(venue.openingTime);
    if (date === now.date) {
      cursor = Math.max(cursor, toMinutes(now.time)); // today: skip times already past
    }

    const freeRanges = [];
    // Gaps shorter than the minimum booking length cannot be booked, so hide them
    const addFree = (from, to) => {
      if (to - from >= MIN_BOOKING_MINUTES) {
        freeRanges.push({ startTime: toTime(from), endTime: toTime(to) });
      }
    };

    for (const b of bookings) {
      const start = toMinutes(b.startTime);
      const end = toMinutes(b.endTime);
      if (start > cursor) addFree(cursor, Math.min(start, closing));
      cursor = Math.max(cursor, end);
    }
    if (closing > cursor) addFree(cursor, closing);

    res.status(200).json({
      venue: {
        id: venue._id,
        name: venue.name,
        openingTime: venue.openingTime,
        closingTime: venue.closingTime,
        pricePerHour: venue.pricePerHour,
      },
      date,
        bookedRanges: bookings.map((b) => ({
        startTime: b.startTime,
        endTime: b.endTime,
        // booked = confirmed, reserved = held while someone pays
        status: b.status === "confirmed" ? "booked" : "reserved",
      })),
      freeRanges,
    });
  } catch (error) {
    next(error);
  }
};

// ---------- Booking history ----------

const HISTORY_STATUSES = ["confirmed", "cancelled", "pending_payment", "expired"];

// Shared by the player, owner and admin lists.
// Applies optional filters (status, date), pagination and sorting.
const findBookingPage = async ({ baseFilter, query, populate, expiredAsCancelled = false, views = bookingView }) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 50);
  const filter = { ...baseFilter };
  let sortOrder = { date: -1, startTime: -1, _id: -1 };

  // Tabs (players): ?view=active|upcoming|awaiting|history|completed|cancelled|refunded
  if (query.view !== undefined) {
    const picked = typeof query.view === "string" ? views(query.view) : null;
    if (!picked) return { error: "Unknown view" };
    filter.$or = picked.or;
    if (picked.asc) sortOrder = { date: 1, startTime: 1, _id: 1 };
  }

  if (query.status !== undefined) {
    if (
      typeof query.status !== "string" ||
      !HISTORY_STATUSES.includes(query.status)
    ) {
      return { error: `Status must be one of: ${HISTORY_STATUSES.join(", ")}` };
    }
    filter.status = query.status;
    // For players, a booking that ran out of time counts as cancelled
    if (expiredAsCancelled && query.status === "cancelled") {
      filter.status = { $in: ["cancelled", "expired"] };
    }
  }
  

  if (query.date !== undefined) {
    if (typeof query.date !== "string" || !isValidDate(query.date)) {
      return { error: "Date must be a valid date in YYYY-MM-DD format" };
    }
    filter.date = query.date;
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate(populate)
      .sort(sortOrder)
      .skip((page - 1) * limit)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  return {
    data: { page, limit, total, totalPages: Math.ceil(total / limit), bookings },
  };
};

// The reason someone gave when cancelling, in readable words
const describeReason = ({ reason, note }) => {
  // "Other" shows only what the person wrote; the others show their label (plus the note, if any)
  if (reason === "other" || !reason) return note || "Other reason.";
  const found = Object.values(CANCELLATION_REASONS).flat().find((r) => r.code === reason);
  const label = found ? found.label : String(reason).replace(/_/g, " ");
  return note ? `${label}: ${note}` : label;
};

// Why a booking was cancelled, in words the player understands
const cancelReasonFor = (booking, payment) => {
  if (booking.cancellation && (booking.cancellation.note || booking.cancellation.reason)) {
    return describeReason(booking.cancellation);
  }
  // A cancelled payment is the real reason, even if the booking timed out afterwards
  if (payment && payment.status === "cancelled") return "The payment was cancelled.";
  if (booking.status === "expired") return "Payment session expired.";
  return "The booking was cancelled.";
};

// Adds the payment details to each booking of the player's history.
// Shows the paid attempt if there is one, otherwise the most recent attempt.
const withPayments = async (bookings) => {
  const payments = await Payment.find({ booking: { $in: bookings.map((b) => b._id) } }).sort({
    createdAt: -1,
  });
  const chosen = new Map();
  for (const p of payments) {
    const key = String(p.booking);
    const current = chosen.get(key);
    if (!current || (p.status === "succeeded" && current.status !== "succeeded")) {
      chosen.set(key, p);
    }
  }
  const now = new Date();
  return bookings.map((b) => {
    const p = chosen.get(String(b._id));
    const startsInMin = minutesUntil(b.date, b.startTime);
    const endedMinAgo = -minutesUntil(b.date, b.endTime);
    const isCash = b.status === "confirmed" && b.paymentMethod === "cash" && !b.cashPaidAt;
    return {
      ...b.toObject(),
      payment: p
        ? {
            id: p._id,
            method: p.method,
            status: p.status,
            amount: p.amount,
            transactionUuid: p.transactionUuid,
            gatewayTransactionId: p.gatewayTransactionId,
            paidAt: p.paidAt,
            refundRequired: p.refundRequired,
          }
        : null,
      // Only for cancelled bookings: the reason to show
      cancelReason: ["cancelled", "expired"].includes(b.status) ? cancelReasonFor(b, p) : null,
      // The player can still pay while the reserved time has not run out
      canPay: b.status === "pending_payment" && Boolean(b.holdExpiresAt) && b.holdExpiresAt > now,
      // Can the player still cancel? (confirmed, and at least 1.5 hours before the start)
      canCancel: b.status === "confirmed" && startsInMin >= CANCEL_CUTOFF_MINUTES,
      cancelCutoffMinutes: CANCEL_CUTOFF_MINUTES,
      // Cash to pay at the turf: "overdue" once the game has ended (minutes since it ended)
      cashDue: isCash,
      cashPaid: b.paymentMethod === "cash" && Boolean(b.cashPaidAt),
      cashPaidAt: b.cashPaidAt || null,
      overdueMinutes: isCash && endedMinAgo > 0 ? Math.floor(endedMinAgo) : 0,
      // Game finished (used by the History tabs)
      finished: b.status === "confirmed" && endedMinAgo > 0,
    };
  });
};

// GET /api/bookings/mine?status=&date=&page=&limit=  (player: own history)
const getMyBookings = async (req, res, next) => {
  try {
    await expireStaleHolds();
    const result = await findBookingPage({
      baseFilter: { player: req.user._id },
      query: req.query,
      populate: [{ path: "venue", select: "name address" }],
      expiredAsCancelled: true,
    });
    if (result.error) return res.status(400).json({ message: result.error });
    res.status(200).json({
      ...result.data,
      bookings: await withPayments(result.data.bookings),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/bookings/upcoming  (player: next confirmed bookings and reserved ones waiting for payment)
const getUpcomingBookings = async (req, res, next) => {
  try {
    await expireStaleHolds();
    const now = getNow();
    const bookings = await Booking.find({
      player: req.user._id,
      $or: [
        // Confirmed and not finished yet
        {
          status: "confirmed",
          $or: [{ date: { $gt: now.date } }, { date: now.date, endTime: { $gt: now.time } }],
        },
        // Reserved, and the player can still pay
        { status: "pending_payment", holdExpiresAt: { $gt: new Date() } },
      ],
    })
      .populate("venue", "name address")
      .sort({ date: 1, startTime: 1, _id: 1 })
      .limit(5);

    res.status(200).json({ bookings: await withPayments(bookings) });
  } catch (error) {
    next(error);
  }
};

// Adds the details the owner's Bookings page needs to each booking
const decorateForOwner = (bookings) =>
  bookings.map((b) => {
    const startsInMin = minutesUntil(b.date, b.startTime);
    const endedMinAgo = -minutesUntil(b.date, b.endTime);
    const isCash = b.paymentMethod === "cash" && b.status === "confirmed";
    return {
      ...b.toObject(),
      cancelReason: b.status === "cancelled" ? cancelReasonFor(b, null) : null,
      finished: b.status === "confirmed" && endedMinAgo > 0,
      // cash: waiting for the owner to mark it paid
      cashDue: isCash && !b.cashPaidAt,
      cashPaid: b.paymentMethod === "cash" && Boolean(b.cashPaidAt),
      overdueMinutes: isCash && !b.cashPaidAt && endedMinAgo > 0 ? Math.floor(endedMinAgo) : 0,
      // the owner can cancel until the game starts
      canCancel: b.status === "confirmed" && startsInMin > 0,
    };
  });

// GET /api/bookings/my-venues?venueId=&view=&status=&date=  (owner: bookings at own venues)
const getOwnerBookings = async (req, res, next) => {
  try {
    const ownedIds = await Venue.find({ owner: req.user._id }).distinct("_id");
    let baseFilter = { venue: { $in: ownedIds } };

    if (req.query.venueId !== undefined) {
      const { venueId } = req.query;
      if (typeof venueId !== "string" || !mongoose.isValidObjectId(venueId)) {
        return res.status(400).json({ message: "venueId must be a valid id" });
      }
      // Owners can only look at their own venues
      if (!ownedIds.some((v) => String(v) === venueId)) {
        return res.status(404).json({ message: "Venue not found" });
      }
      baseFilter = { venue: venueId };
    }

    const result = await findBookingPage({
      baseFilter,
      query: req.query,
      populate: [
        { path: "venue", select: "name address" },
        { path: "player", select: "name email" },
      ],
      views: ownerBookingView,
    });
    if (result.error) return res.status(400).json({ message: result.error });
    res.status(200).json({ ...result.data, bookings: decorateForOwner(result.data.bookings) });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/bookings/:id/cash-paid  (owner: the player paid cash at the turf)
const markCashPaid = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Booking not found" });
    }
    const booking = await Booking.findById(req.params.id).populate("venue", "owner");
    if (!booking || !booking.venue || !booking.venue.owner.equals(req.user._id)) {
      return res.status(404).json({ message: "Booking not found" });
    }
    if (booking.status !== "confirmed" || booking.paymentMethod !== "cash") {
      return res.status(400).json({ message: "Only confirmed pay-at-turf bookings can be marked as paid" });
    }
    if (booking.cashPaidAt) {
      return res.status(400).json({ message: "This booking is already marked as paid" });
    }

    // Only succeeds while it is still unpaid, so two taps cannot both win
    const updated = await Booking.findOneAndUpdate(
      { _id: booking._id, status: "confirmed", paymentMethod: "cash", cashPaidAt: null },
      { $set: { cashPaidAt: new Date(), cashPaidBy: req.user._id } },
      { new: true }
    ).populate([
      { path: "venue", select: "name address" },
      { path: "player", select: "name email" },
    ]);
    if (!updated) {
      return res.status(400).json({ message: "This booking is already marked as paid" });
    }
    res.status(200).json({ message: "Marked as paid", booking: decorateForOwner([updated])[0] });
  } catch (error) {
    next(error);
  }
};

// GET /api/bookings/owner/summary  (owner: numbers and today's games for the dashboard home)
const getOwnerSummary = async (req, res, next) => {
  try {
    await expireStaleHolds();
    const venues = await Venue.find({ owner: req.user._id }).select("status");
    const venueIds = venues.map((v) => v._id);

    // e.g. { approved: 2, pending: 1 }
    const venueStatus = {};
    venues.forEach((v) => {
      venueStatus[v.status] = (venueStatus[v.status] || 0) + 1;
    });

    const now = getNow();
    const [todayBookings, upcomingCount] = await Promise.all([
      Booking.find({ venue: { $in: venueIds }, status: "confirmed", date: now.date })
        .populate("venue", "name")
        .sort({ startTime: 1 })
        .limit(30),
      Booking.countDocuments({
        venue: { $in: venueIds },
        status: "confirmed",
        $or: [{ date: { $gt: now.date } }, { date: now.date, startTime: { $gt: now.time } }],
      }),
    ]);

    res.status(200).json({
      venueCount: venues.length,
      venueStatus,
      todayCount: todayBookings.length,
      upcomingCount,
      today: todayBookings.map((b) => ({
        _id: b._id,
        venue: b.venue ? { _id: b.venue._id, name: b.venue.name } : null,
        startTime: b.startTime,
        endTime: b.endTime,
        contactName: b.contactName,
        contactPhone: b.contactPhone,
        paymentMethod: b.paymentMethod,
        cashPaid: Boolean(b.cashPaidAt),
        price: b.price,
        phase: b.endTime <= now.time ? "finished" : b.startTime <= now.time ? "ongoing" : "upcoming",
      })),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/bookings?venueId=&status=&date=  (admin: all bookings)
const getAllBookings = async (req, res, next) => {
  try {
    const baseFilter = {};

    if (req.query.venueId !== undefined) {
      const { venueId } = req.query;
      if (typeof venueId !== "string" || !mongoose.isValidObjectId(venueId)) {
        return res.status(400).json({ message: "venueId must be a valid id" });
      }
      baseFilter.venue = venueId;
    }

    const result = await findBookingPage({
      baseFilter,
      query: req.query,
      populate: [
        { path: "venue", select: "name address" },
        { path: "player", select: "name email" },
        { path: "cancellation.cancelledBy", select: "name email" },
      ],
    });
    if (result.error) return res.status(400).json({ message: result.error });
    res.status(200).json(result.data);
  } catch (error) {
    next(error);
  }
};

// ---------- Cancellation ----------

// GET /api/bookings/cancellation-reasons  (reasons for the logged-in role)
const getCancellationReasons = (req, res) => {
  res.status(200).json({ reasons: CANCELLATION_REASONS[req.user.role] });
};

// PATCH /api/bookings/:id/cancel  body: { "reason": "<code>", "note": "optional text" }
const cancelBooking = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const role = req.user.role;
    const { reason, note } = req.body;

    // The reason must be one of the options offered to this role
    const allowedCodes = (CANCELLATION_REASONS[role] || []).map((r) => r.code);
    if (typeof reason !== "string" || !allowedCodes.includes(reason)) {
      return res.status(400).json({
        message: "Please choose a cancellation reason",
        allowedReasons: allowedCodes,
      });
    }

    if (note !== undefined && typeof note !== "string") {
      return res.status(400).json({ message: "Note must be text" });
    }
    const cleanNote = typeof note === "string" ? note.trim() : "";

    // "Other" needs a written explanation
    if (reason === "other" && cleanNote.length < 3) {
      return res.status(400).json({
        message: "Please describe the reason (at least 3 characters)",
      });
    }
    if (cleanNote.length > 300) {
      return res
        .status(400)
        .json({ message: "Note cannot exceed 300 characters" });
    }

    const booking = await Booking.findById(req.params.id).populate(
      "venue",
      "owner name"
    );
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // Who may cancel: the player who booked, the owner of that venue, or any admin
    if (role === "player" && !booking.player.equals(req.user._id)) {
      return res.status(403).json({ message: "This is not your booking" });
    }
    if (
      role === "owner" &&
      !(booking.venue && booking.venue.owner.equals(req.user._id))
    ) {
      return res
        .status(403)
        .json({ message: "This booking is not at one of your venues" });
    }

    if (booking.status === "cancelled") {
      return res
        .status(400)
        .json({ message: "This booking is already cancelled" });
    }

    // A booking that has already started cannot be cancelled
    const now = getNow();
    if (
      booking.date < now.date ||
      (booking.date === now.date && booking.startTime <= now.time)
    ) {
      return res.status(400).json({
        message: "A booking that has already started cannot be cancelled",
      });
    }

    // Players can only cancel up to 1.5 hours before the start
    // (owners and admins can still cancel later, for example when a turf is closed)
    if (
      role === "player" &&
      minutesUntil(booking.date, booking.startTime) < CANCEL_CUTOFF_MINUTES
    ) {
      return res.status(400).json({
        message: "Bookings can only be cancelled up to 1 hour 30 minutes before the start time.",
      });
    }

    const cancellation = {
      cancelledBy: req.user._id,
      cancelledByRole: role,
      reason,
      cancelledAt: new Date(),
    };
    if (cleanNote) cancellation.note = cleanNote;

    // Only succeeds while the booking is still confirmed, so two simultaneous
    // cancellations cannot overwrite each other's details
    const cancelled = await Booking.findOneAndUpdate(
      { _id: booking._id, status: "confirmed" },
      { $set: { status: "cancelled", cancellation } },
      { new: true, runValidators: true }
    );

    if (!cancelled) {
      return res
        .status(400)
        .json({ message: "This booking is already cancelled" });
    }

    // When the owner or an admin cancels, tell the player (a failure here must not undo the cancel)
    if (role !== "player") {
      try {
        const dayText = new Intl.DateTimeFormat("en-US", {
          timeZone: "UTC", weekday: "short", day: "numeric", month: "short",
        }).format(new Date(`${cancelled.date}T00:00:00Z`));
        const clock = (t) => {
          const h = Number(t.slice(0, 2));
          return `${h % 12 || 12}:${t.slice(3, 5)} ${h < 12 ? "AM" : "PM"}`;
        };
        const venueName = booking.venue ? booking.venue.name : "the turf";
        await Notification.create({
          user: cancelled.player,
          type: "booking_cancelled",
          title: role === "owner" ? "Booking cancelled by the turf" : "Booking cancelled by KhelMandal",
          message: `${role === "owner" ? `The owner of ${venueName}` : "KhelMandal"} cancelled your booking on ${dayText}, ${clock(cancelled.startTime)} – ${clock(cancelled.endTime)}. Reason: ${describeReason(cancellation)}`,
          booking: cancelled._id,
        });
      } catch (notifyError) {
        console.error("Could not save the cancellation notification:", notifyError.message);
      }
    }

    res.status(200).json({ message: "Booking cancelled", booking: cancelled });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getUpcomingBookings,
  getOwnerBookings,
  markCashPaid,
  getOwnerSummary,
  getAllBookings,
  cancelBooking,
  getCancellationReasons,
  getVenueAvailability,
  getNow,
};
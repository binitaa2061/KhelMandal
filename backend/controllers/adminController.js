const mongoose = require("mongoose");
const Venue = require("../models/Venue");
const User = require("../models/User");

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

const userRoles = ["player", "owner", "admin"];
const userStatuses = ["active", "suspended"];

// Escape special characters so user input is treated as plain text in a search
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/admin/users?role=&status=&search=&page=&limit=
const getUsers = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const { role, status, search } = req.query;
    const filter = {};

    if (role !== undefined) {
      if (typeof role !== "string" || !userRoles.includes(role)) {
        return res
          .status(400)
          .json({ message: "Role must be one of: player, owner, admin" });
      }
      filter.role = role;
    }

    if (status !== undefined) {
      if (typeof status !== "string" || !userStatuses.includes(status)) {
        return res
          .status(400)
          .json({ message: "Status must be one of: active, suspended" });
      }
      // Older accounts have no status stored, so "active" means "not suspended"
      filter.status = status === "active" ? { $ne: "suspended" } : "suspended";
    }

    if (search !== undefined) {
      if (typeof search !== "string") {
        return res.status(400).json({ message: "Search must be text" });
      }
      const term = search.trim().slice(0, 50);
      if (term) {
        const pattern = new RegExp(escapeRegex(term), "i");
        filter.$or = [{ name: pattern }, { email: pattern }];
      }
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("-__v")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    res.status(200).json({
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      users,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/users/:id/status
// body: { "status": "suspended", "reason": "..." } or { "status": "active" }
const updateUserStatus = async (req, res, next) => {
  try {
    const { status, reason } = req.body;

    if (status !== "active" && status !== "suspended") {
      return res
        .status(400)
        .json({ message: "Status must be either 'active' or 'suspended'" });
    }

    let cleanReason = "";
    if (status === "suspended") {
      if (typeof reason !== "string" || reason.trim().length < 3) {
        return res.status(400).json({
          message: "Please give a reason for the suspension (at least 3 characters)",
        });
      }
      cleanReason = reason.trim();
      if (cleanReason.length > 300) {
        return res
          .status(400)
          .json({ message: "Reason cannot exceed 300 characters" });
      }
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user._id.equals(req.user._id)) {
      return res
        .status(400)
        .json({ message: "You cannot change your own account status" });
    }

    if (user.role === "admin") {
      return res
        .status(403)
        .json({ message: "Admin accounts cannot be suspended here" });
    }

    const update =
      status === "suspended"
        ? {
            $set: {
              status: "suspended",
              suspension: {
                reason: cleanReason,
                suspendedBy: req.user._id,
                suspendedAt: new Date(),
              },
            },
          }
        : { $set: { status: "active" }, $unset: { suspension: "" } };

    const updated = await User.findOneAndUpdate(
      { _id: user._id, role: { $ne: "admin" } },
      update,
      { new: true }
    ).select("-__v");

    res.status(200).json({
      message: status === "suspended" ? "User suspended" : "User reactivated",
      user: updated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getVenuesForReview,
  updateVenueStatus,
  getUsers,
  updateUserStatus,
};
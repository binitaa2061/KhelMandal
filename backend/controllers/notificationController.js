const mongoose = require("mongoose");
const Notification = require("../models/Notification");

// GET /api/notifications  -> the latest 30 for the logged-in user, newest first
const getMyNotifications = async (req, res, next) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30),
      Notification.countDocuments({ user: req.user._id, readAt: { $exists: false } }),
    ]);
    res.status(200).json({ notifications, unreadCount });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/notifications/read-all  -> marks all of the user's notifications as read
const markAllRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { user: req.user._id, readAt: { $exists: false } },
      { $set: { readAt: new Date() } }
    );
    res.status(200).json({ message: "All notifications marked as read" });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/notifications/:id  -> removes one of the user's own notifications
const deleteNotification = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Notification not found" });
    }
    const result = await Notification.deleteOne({ _id: req.params.id, user: req.user._id });
    if (!result.deletedCount) return res.status(404).json({ message: "Notification not found" });
    res.status(200).json({ message: "Notification removed" });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyNotifications, markAllRead, deleteNotification };
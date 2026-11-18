const User = require("../models/User");

// Ids of owners whose accounts are suspended. Their venues are hidden from players.
const getSuspendedOwnerIds = () =>
  User.find({ role: "owner", status: "suspended" }).distinct("_id");

module.exports = { getSuspendedOwnerIds };
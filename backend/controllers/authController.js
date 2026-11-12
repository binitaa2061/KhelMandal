const User = require("../models/User");

const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // Require strings (blocks objects like { "$ne": null } from reaching the database)
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res
        .status(400)
        .json({ message: "Name, email and password are required" });
    }

    // Only players and owners can self-register. Admins are never created here.
    const allowedRoles = ["player", "owner"];
    if (role !== undefined && !allowedRoles.includes(role)) {
      return res
        .status(400)
        .json({ message: "Role must be either 'player' or 'owner'" });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: "Email is already registered" });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || "player",
    });

    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const message = Object.values(error.errors)
        .map((e) => e.message)
        .join(", ");
      return res.status(400).json({ message });
    }
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email is already registered" });
    }
    next(error);
  }
};

module.exports = { register };
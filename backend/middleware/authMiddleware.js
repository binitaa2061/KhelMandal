const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Requires a valid token. Attaches the current user to req.user.
const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized, token missing" });
    }

    const token = header.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    // Load the user from the database so deleted users can't keep using old tokens
    const user = await User.findById(decoded.id);
    if (!user) {
      return res
        .status(401)
        .json({ message: "Not authorized, user no longer exists" });
    }
    if (user.status === "suspended") {
      return res
        .status(403)
        .json({ message: "This account has been suspended" });
    }
        // Tokens issued before the last password change are no longer valid
    if (
      user.passwordChangedAt &&
      decoded.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)
    ) {
      return res
        .status(401)
        .json({ message: "Your password was changed. Please log in again" });
    }

    req.user = user;
    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res
        .status(401)
        .json({ message: "Not authorized, invalid or expired token" });
    }
    next(error);
  }
};

// Allows only the listed roles. Must run after protect.
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res
      .status(403)
      .json({ message: "Forbidden: you do not have permission to do this" });
  }
  next();
};

module.exports = { protect, authorize };
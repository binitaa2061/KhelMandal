const rateLimit = require("express-rate-limit");

const tooMany = { message: "Too many requests. Please try again later." };

// Signup routes: they send or check codes
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: tooMany,
});

// Login routes: limits password guessing and code emails per IP address
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: tooMany,
});

module.exports = { otpLimiter, authLimiter };
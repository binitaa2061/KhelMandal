const rateLimit = require("express-rate-limit");

// Limits requests per IP address on routes that send or check codes
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests. Please try again later." },
});

module.exports = { otpLimiter };
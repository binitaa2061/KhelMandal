const express = require("express");
const {
  requestSignupCode,
  verifySignup,
  login,
  getMe,
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { otpLimiter } = require("../middleware/rateLimiters");

const router = express.Router();

router.post("/signup/request-code", otpLimiter, requestSignupCode);
router.post("/signup/verify", otpLimiter, verifySignup);
router.post("/login", login);
router.get("/me", protect, getMe);

module.exports = router;
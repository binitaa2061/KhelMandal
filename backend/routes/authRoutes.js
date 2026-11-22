const express = require("express");
const {
  requestSignupCode,
  verifySignup,
  login,
  verifyDevice,
  getMe,
  requestPasswordReset,
  resetPassword,
  verifyResetCode,
  checkUsername,
  googleAuth,
  completeGoogleSignup
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { otpLimiter, authLimiter } = require("../middleware/rateLimiters");

const router = express.Router();

router.post("/signup/request-code", otpLimiter, requestSignupCode);
router.post("/signup/verify", otpLimiter, verifySignup);
router.get("/username-available", authLimiter, checkUsername);
router.post("/login", authLimiter, login);
router.post("/login/verify-device", authLimiter, verifyDevice);
router.get("/me", protect, getMe);
router.post("/password/request-reset", otpLimiter, requestPasswordReset);
router.post("/password/verify-code", otpLimiter, verifyResetCode);
router.post("/password/reset", otpLimiter, resetPassword);
router.post("/google", authLimiter, googleAuth);
router.post("/google/complete", authLimiter, completeGoogleSignup);

module.exports = router;
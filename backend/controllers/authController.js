const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { parseEmail, parsePhone } = require("../utils/validators");
const { issueOtp, verifyOtp, OtpError } = require("../services/otpService");
const {
  isTrustedDevice,
  trustNewDevice,
  revokeAllDevices,
} = require("../services/deviceService");
const { checkPassword } = require("../utils/passwordRules");

const createToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not defined. Check your backend/.env file.");
  }
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
};

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
});

// POST /api/auth/signup/request-code   body: { email }
const requestSignupCode = async (req, res, next) => {
  try {
    const parsed = parseEmail(req.body.email);
    if (parsed.error) {
      return res.status(400).json({ message: parsed.error, field: "email" });
    }

    const exists = await User.exists({ email: parsed.value });
    if (exists) {
      return res.status(409).json({
        message: "This email address is already registered",
        field: "email",
      });
    }

    await issueOtp({ email: parsed.value, purpose: "signup" });

    res.status(200).json({
      message: "Verification code sent to your email",
      email: parsed.value,
    });
  } catch (error) {
    if (error instanceof OtpError) {
      return res.status(error.status).json({ message: error.message });
    }
    next(error);
  }
};

// POST /api/auth/signup/verify   body: { email, code, name, password, role?, phone? }
const verifySignup = async (req, res, next) => {
  try {
    const { code, name, password, role } = req.body;

    const email = parseEmail(req.body.email);
    if (email.error) {
      return res.status(400).json({ message: email.error, field: "email" });
    }

    if (typeof code !== "string" || !/^\d{6}$/.test(code)) {
      return res
        .status(400)
        .json({ message: "Code must be 6 digits", field: "code" });
    }

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res
        .status(400)
        .json({ message: "Name and password are required" });
    }
    const passwordCheck = checkPassword(password, { email: email.value, name });
    if (passwordCheck.error) {
      return res
        .status(400)
        .json({ message: passwordCheck.error, field: "password" });
    }
    // Only players and owners can self-register. Admins are never created here.
    const allowedRoles = ["player", "owner"];
    if (role !== undefined && !allowedRoles.includes(role)) {
      return res
        .status(400)
        .json({ message: "Role must be either 'player' or 'owner'" });
    }

    // Phone is optional, but if given it must be valid
    const phone = parsePhone(req.body.phone);
    if (phone.error) {
      return res.status(400).json({ message: phone.error, field: "phone" });
    }

    // Check the account details first, so a typo doesn't use up the code
    const user = new User({
      name,
      email: email.value,
      phone: phone.value,
      password,
      role: role || "player",
    });
    await user.validate();

    await verifyOtp({ email: email.value, purpose: "signup", code });

    await user.save();

    // The device that just proved its email is trusted from now on
    const deviceToken = await trustNewDevice(user._id, req.get("user-agent"));

    res.status(201).json({
      message: "Account created",
      token: createToken(user),
      deviceToken,
      user: publicUser(user),
    });
  } catch (error) {
    if (error instanceof OtpError) {
      return res.status(error.status).json({ message: error.message });
    }
    if (error.name === "ValidationError") {
      const message = Object.values(error.errors)
        .map((e) => e.message)
        .join(", ");
      return res.status(400).json({ message });
    }
    if (error.code === 11000) {
      return res.status(409).json({
        message: "This email address is already registered",
        field: "email",
      });
    }
    next(error);
  }
};

// POST /api/auth/login   body: { email, password, deviceToken? }
const login = async (req, res, next) => {
  try {
    const { password, deviceToken } = req.body;
    const parsed = parseEmail(req.body.email);

    if (parsed.error) {
      return res.status(400).json({ message: parsed.error, field: "email" });
    }
    if (typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Password is required" });
    }

    // password has select: false, so we must ask for it explicitly
    const user = await User.findOne({ email: parsed.value }).select(
      "+password"
    );

    // Same message for "no such user" and "wrong password" so attackers can't tell which accounts exist
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (user.status === "suspended") {
      return res.status(403).json({
        message:
          "This account has been suspended. Please contact the KhelMandal team.",
      });
    }

    // Known device: log in directly
    if (await isTrustedDevice(user._id, deviceToken)) {
      return res.status(200).json({
        message: "Login successful",
        token: createToken(user),
        user: publicUser(user),
      });
    }

    // New device: email a code first. No token is issued yet.
    await issueOtp({ email: user.email, purpose: "new_device" });

    res.status(202).json({
      message:
        "New device detected. We sent a verification code to your email",
      requiresDeviceVerification: true,
      email: user.email,
    });
  } catch (error) {
    if (error instanceof OtpError) {
      return res.status(error.status).json({ message: error.message });
    }
    next(error);
  }
};

// POST /api/auth/login/verify-device   body: { email, password, code }
const verifyDevice = async (req, res, next) => {
  try {
    const { password, code } = req.body;
    const parsed = parseEmail(req.body.email);

    if (parsed.error) {
      return res.status(400).json({ message: parsed.error, field: "email" });
    }
    if (typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Password is required" });
    }
    if (typeof code !== "string" || !/^\d{6}$/.test(code)) {
      return res
        .status(400)
        .json({ message: "Code must be 6 digits", field: "code" });
    }

    const user = await User.findOne({ email: parsed.value }).select(
      "+password"
    );
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
     if (user.status === "suspended") {
      return res.status(403).json({
        message:
          "This account has been suspended. Please contact the KhelMandal team.",
      });
    }

    await verifyOtp({ email: user.email, purpose: "new_device", code });

    const deviceToken = await trustNewDevice(user._id, req.get("user-agent"));

    res.status(200).json({
      message: "Device verified. Login successful",
      token: createToken(user),
      deviceToken,
      user: publicUser(user),
    });
  } catch (error) {
    if (error instanceof OtpError) {
      return res.status(error.status).json({ message: error.message });
    }
    next(error);
  }
};

const getMe = (req, res) => {
  res.status(200).json({ user: publicUser(req.user) });
};
// POST /api/auth/password/request-reset   body: { email }
const requestPasswordReset = async (req, res, next) => {
  try {
    const parsed = parseEmail(req.body.email);
    if (parsed.error) {
      return res.status(400).json({ message: parsed.error, field: "email" });
    }

    const exists = await User.exists({ email: parsed.value });
    if (exists) {
      // Sent in the background, so the response looks the same whether or not
      // the account exists. Problems (like the 60-second wait) are only logged.
      issueOtp({ email: parsed.value, purpose: "password_reset" }).catch(
        (error) => {
          console.error(`Password reset code not sent: ${error.message}`);
        }
      );
    }

    res.status(200).json({
      message:
        "If an account exists for this email, we sent a reset code. It expires in 10 minutes.",
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/password/reset   body: { email, code, newPassword }
const resetPassword = async (req, res, next) => {
  try {
    const { code, newPassword } = req.body;
    const parsed = parseEmail(req.body.email);

    if (parsed.error) {
      return res.status(400).json({ message: parsed.error, field: "email" });
    }
    if (typeof code !== "string" || !/^\d{6}$/.test(code)) {
      return res
        .status(400)
        .json({ message: "Code must be 6 digits", field: "code" });
    }
    if (typeof newPassword !== "string" || !newPassword) {
      return res
        .status(400)
        .json({ message: "New password is required", field: "newPassword" });
    }
    const passwordCheck = checkPassword(newPassword, { email: parsed.value });
    if (passwordCheck.error) {
      return res
        .status(400)
        .json({ message: passwordCheck.error, field: "newPassword" });
    }

    const user = await User.findOne({ email: parsed.value });

    // Same message as a wrong code, so this doesn't reveal which emails are registered
    if (!user) {
      return res.status(400).json({
        message: "This code is no longer valid. Please request a new one",
      });
    }

    // Check the new password first, so a typo doesn't use up the code
    user.password = newPassword;
    await user.validate();

    await verifyOtp({ email: user.email, purpose: "password_reset", code });

    await user.save(); // hashes the password and records passwordChangedAt

    // Forget every old device, then trust the one that just proved its email
    await revokeAllDevices(user._id);

    if (user.status === "suspended") {
      return res.status(200).json({
        message:
          "Password updated, but this account is suspended. Please contact the KhelMandal team.",
      });
    }

    const deviceToken = await trustNewDevice(user._id, req.get("user-agent"));

    res.status(200).json({
      message: "Password updated",
      token: createToken(user),
      deviceToken,
      user: publicUser(user),
    });
  } catch (error) {
    if (error instanceof OtpError) {
      return res.status(error.status).json({ message: error.message });
    }
    if (error.name === "ValidationError") {
      const message = Object.values(error.errors)
        .map((e) => e.message)
        .join(", ");
      return res.status(400).json({ message });
    }
    next(error);
  }
};

module.exports = {
  requestSignupCode,
  verifySignup,
  login,
  verifyDevice,
  requestPasswordReset,
  resetPassword,
  getMe,
};
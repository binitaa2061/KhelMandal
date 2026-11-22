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
const { parseName } = require("../utils/nameRules");
const { parseUsername } = require("../utils/usernameRules");
const { OAuth2Client } = require("google-auth-library");

// rememberMe: true = 30 days, false = 1 day, not given = JWT_EXPIRES_IN (default 7 days)
const createToken = (user, rememberMe) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not defined. Check your backend/.env file.");
  }
  const expiresIn =
    rememberMe === true
      ? "30d"
      : rememberMe === false
        ? "1d"
        : process.env.JWT_EXPIRES_IN || "7d";
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn,
  });
};

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  username: user.username,
  email: user.email,
  phone: user.phone,
  role: user.role,
});

// People log in with their username. An email is also accepted, so accounts made
// before usernames existed (and admins) can still log in.
// Returns { user } (maybe null) or { error, field }.
const findByIdentifier = async (identifier) => {
  if (typeof identifier !== "string" || !identifier.trim()) {
    return { error: "Username is required", field: "identifier" };
  }
  const value = identifier.trim().toLowerCase();
  if (value.includes("@")) {
    const parsed = parseEmail(value);
    if (parsed.error) return { error: parsed.error, field: "identifier" };
    return { user: await User.findOne({ email: parsed.value }).select("+password") };
  }
  return { user: await User.findOne({ username: value }).select("+password") };
};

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

// POST /api/auth/signup/verify
// body: { email, code, name, username, password, role?, phone? }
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

    const parsedName = parseName(name);
    if (parsedName.error) {
      return res
        .status(400)
        .json({ message: parsedName.error, field: "name" });
    }

    const parsedUsername = parseUsername(req.body.username);
    if (parsedUsername.error) {
      return res
        .status(400)
        .json({ message: parsedUsername.error, field: "username" });
    }

    if (typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Password is required", field: "password" });
    }
    const passwordCheck = checkPassword(password, {
      email: email.value,
      name: parsedName.value,
      username: parsedUsername.value,
    });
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

    // Check the username first, so a taken name doesn't use up the code
    if (await User.exists({ username: parsedUsername.value })) {
      return res.status(409).json({
        message: "This username is already taken",
        field: "username",
      });
    }

    // Check the account details first, so a typo doesn't use up the code
    const user = new User({
      name: parsedName.value,
      username: parsedUsername.value,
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
      token: createToken(user, true),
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
      const duplicate = error.keyPattern && error.keyPattern.username ? "username" : "email";
      return res.status(409).json({
        message:
          duplicate === "username"
            ? "This username is already taken"
            : "This email address is already registered",
        field: duplicate,
      });
    }
    next(error);
  }
};

// GET /api/auth/username-available?username=bini_01
// Lets the sign-up page say "taken" or "available" while the person types.
const checkUsername = async (req, res, next) => {
  try {
    const parsed = parseUsername(req.query.username);
    if (parsed.error) {
      return res.status(200).json({ available: false, message: parsed.error });
    }
    const taken = await User.exists({ username: parsed.value });
    res.status(200).json({
      available: !taken,
      message: taken ? "This username is already taken" : "Username is available",
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login   body: { identifier, password, deviceToken?, rememberMe? }
// identifier = username (or email). The old { email } field still works too.
const login = async (req, res, next) => {
  try {
    const { password, deviceToken, rememberMe } = req.body;
    const found = await findByIdentifier(req.body.identifier ?? req.body.email);

    if (found.error) {
      return res.status(400).json({ message: found.error, field: found.field });
    }
    if (typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Password is required", field: "password" });
    }

    const user = found.user;

    // Same message for "no such user" and "wrong password" so attackers can't tell which accounts exist
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid username or password" });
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
        token: createToken(user, rememberMe === true),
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

// POST /api/auth/login/verify-device   body: { identifier, password, code, rememberMe? }
const verifyDevice = async (req, res, next) => {
  try {
    const { password, code, rememberMe } = req.body;
    const found = await findByIdentifier(req.body.identifier ?? req.body.email);

    if (found.error) {
      return res.status(400).json({ message: found.error, field: found.field });
    }
    if (typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Password is required", field: "password" });
    }
    if (typeof code !== "string" || !/^\d{6}$/.test(code)) {
      return res
        .status(400)
        .json({ message: "Code must be 6 digits", field: "code" });
    }

    const user = found.user;
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid username or password" });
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
      token: createToken(user, rememberMe === true),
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

// Sign in with Google. The website sends the "credential" Google gives it; the server
// checks it with Google, so nobody can pretend to be a Google user.
let googleClient;
const getGoogleClient = () => {
  if (!process.env.GOOGLE_CLIENT_ID) {
    throw new Error("GOOGLE_CLIENT_ID is not defined. Check your backend/.env file.");
  }
  if (!googleClient) googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  return googleClient;
};

// Signed with its own secret, so it can never be used as a login token.
const googleProfileSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not defined. Check your backend/.env file.");
  }
  return `${process.env.JWT_SECRET}:google-profile`;
};

const GOOGLE_FAILED_MESSAGE = "Google sign-in failed. Please try again.";

// Returns { profile: { googleId, email, name } } or { error }.
const readGoogleProfile = async (credential) => {
  if (typeof credential !== "string" || !credential) {
    return { error: GOOGLE_FAILED_MESSAGE };
  }
  const client = getGoogleClient(); // config problems should show up as a server error
  try {
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.sub || !payload.email) {
      return { error: GOOGLE_FAILED_MESSAGE };
    }
    if (payload.email_verified !== true) {
      return { error: "Your Google email address is not verified." };
    }
    return {
      profile: {
        googleId: payload.sub,
        email: payload.email.toLowerCase(),
        name: payload.name || "",
      },
    };
  } catch {
    return { error: GOOGLE_FAILED_MESSAGE };
  }
};

// POST /api/auth/google   body: { credential, rememberMe? }
// Existing account -> logged in (200). New person -> 202 with a profileToken, and the
// website asks for a username and role before the account is created.
const googleAuth = async (req, res, next) => {
  try {
    const { credential, rememberMe } = req.body;
    const result = await readGoogleProfile(credential);
    if (result.error) {
      return res.status(401).json({ message: result.error });
    }
    const { googleId, email, name } = result.profile;

    const user =
      (await User.findOne({ googleId })) || (await User.findOne({ email }));

    if (!user) {
      const profileToken = jwt.sign(
        { purpose: "google_signup", googleId, email, name },
        googleProfileSecret(),
        { expiresIn: "15m" }
      );
      return res.status(202).json({
        needsProfile: true,
        profileToken,
        email,
        name,
      });
    }

    if (user.googleId && user.googleId !== googleId) {
      return res.status(401).json({ message: GOOGLE_FAILED_MESSAGE });
    }
    if (user.status === "suspended") {
      return res.status(403).json({
        message:
          "This account has been suspended. Please contact the KhelMandal team.",
      });
    }

    // Google has verified this email, so an older account with the same email is linked
    if (!user.googleId) {
      user.googleId = googleId;
      await user.save();
    }

    const deviceToken = await trustNewDevice(user._id, req.get("user-agent"));

    res.status(200).json({
      message: "Login successful",
      token: createToken(user, rememberMe === true),
      deviceToken,
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/google/complete
// body: { profileToken, name, username, role?, phone?, rememberMe? }
const completeGoogleSignup = async (req, res, next) => {
  try {
    const { profileToken, role, rememberMe } = req.body;

    let payload;
    try {
      payload = jwt.verify(String(profileToken), googleProfileSecret());
    } catch {
      return res.status(401).json({
        message: "This sign-up session has expired. Please start again",
        field: "profileToken",
      });
    }
    if (payload.purpose !== "google_signup") {
      return res.status(401).json({
        message: "This sign-up session has expired. Please start again",
        field: "profileToken",
      });
    }

    const parsedName = parseName(req.body.name);
    if (parsedName.error) {
      return res.status(400).json({ message: parsedName.error, field: "name" });
    }
    const parsedUsername = parseUsername(req.body.username);
    if (parsedUsername.error) {
      return res
        .status(400)
        .json({ message: parsedUsername.error, field: "username" });
    }

    const allowedRoles = ["player", "owner"];
    if (role !== undefined && !allowedRoles.includes(role)) {
      return res
        .status(400)
        .json({ message: "Role must be either 'player' or 'owner'" });
    }

    const phone = parsePhone(req.body.phone);
    if (phone.error) {
      return res.status(400).json({ message: phone.error, field: "phone" });
    }

    if (await User.exists({ username: parsedUsername.value })) {
      return res.status(409).json({
        message: "This username is already taken",
        field: "username",
      });
    }
    if (await User.exists({ email: payload.email })) {
      return res.status(409).json({
        message: "An account with this email already exists. Please log in",
      });
    }

    const user = new User({
      name: parsedName.value,
      username: parsedUsername.value,
      email: payload.email,
      googleId: payload.googleId,
      phone: phone.value,
      role: role || "player",
    });
    await user.save();

    const deviceToken = await trustNewDevice(user._id, req.get("user-agent"));

    res.status(201).json({
      message: "Account created",
      token: createToken(user, rememberMe === true),
      deviceToken,
      user: publicUser(user),
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const message = Object.values(error.errors)
        .map((e) => e.message)
        .join(", ");
      return res.status(400).json({ message });
    }
    if (error.code === 11000) {
      const duplicate = error.keyPattern && error.keyPattern.username ? "username" : "email";
      return res.status(409).json({
        message:
          duplicate === "username"
            ? "This username is already taken"
            : "An account with this email already exists. Please log in",
        field: duplicate,
      });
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

// Reset tokens are signed with a different secret from login tokens, so a reset
// token can never be used to log in.
const resetSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not defined. Check your backend/.env file.");
  }
  return `${process.env.JWT_SECRET}:password-reset`;
};

const RESET_EXPIRED_MESSAGE =
  "This reset session has expired. Please request a new code";

// POST /api/auth/password/verify-code   body: { email, code }
// Step 2 of "forgot password": checks the emailed code. If it is right, returns a
// short-lived resetToken that allows choosing a new password.
const verifyResetCode = async (req, res, next) => {
  try {
    const { code } = req.body;
    const parsed = parseEmail(req.body.email);

    if (parsed.error) {
      return res.status(400).json({ message: parsed.error, field: "email" });
    }
    if (typeof code !== "string" || !/^\d{6}$/.test(code)) {
      return res
        .status(400)
        .json({ message: "Code must be 6 digits", field: "code" });
    }

    const user = await User.findOne({ email: parsed.value });

    // Same message as a wrong code, so this doesn't reveal which emails are registered
    if (!user) {
      return res.status(400).json({
        message: "This code is no longer valid. Please request a new one",
      });
    }

    await verifyOtp({ email: user.email, purpose: "password_reset", code });

    const resetToken = jwt.sign(
      {
        id: user._id,
        purpose: "password_reset",
        // Changes as soon as the password changes, so the token works only once
        pwd: user.passwordChangedAt ? user.passwordChangedAt.getTime() : 0,
      },
      resetSecret(),
      { expiresIn: "10m" }
    );

    res.status(200).json({ message: "Code verified", resetToken });
  } catch (error) {
    if (error instanceof OtpError) {
      return res.status(error.status).json({ message: error.message });
    }
    next(error);
  }
};

// POST /api/auth/password/reset   body: { resetToken, newPassword }
const resetPassword = async (req, res, next) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (typeof resetToken !== "string" || !resetToken) {
      return res.status(401).json({ message: RESET_EXPIRED_MESSAGE, field: "resetToken" });
    }
    if (typeof newPassword !== "string" || !newPassword) {
      return res
        .status(400)
        .json({ message: "New password is required", field: "newPassword" });
    }

    let payload;
    try {
      payload = jwt.verify(resetToken, resetSecret());
    } catch {
      return res.status(401).json({ message: RESET_EXPIRED_MESSAGE, field: "resetToken" });
    }
    if (payload.purpose !== "password_reset") {
      return res.status(401).json({ message: RESET_EXPIRED_MESSAGE, field: "resetToken" });
    }

    const user = await User.findById(payload.id);
    const currentPwd = user && user.passwordChangedAt ? user.passwordChangedAt.getTime() : 0;
    if (!user || currentPwd !== payload.pwd) {
      return res.status(401).json({ message: RESET_EXPIRED_MESSAGE, field: "resetToken" });
    }

    const passwordCheck = checkPassword(newPassword, {
      email: user.email,
      name: user.name,
      username: user.username,
    });
    if (passwordCheck.error) {
      return res
        .status(400)
        .json({ message: passwordCheck.error, field: "newPassword" });
    }

    user.password = newPassword;
    await user.validate();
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
  verifyResetCode,
  checkUsername,
  googleAuth,
  completeGoogleSignup,
};
const crypto = require("crypto");
const Otp = require("../models/Otp");
const { sendEmail } = require("./emailService");

const OTP_LENGTH = 6;
const OTP_EXPIRES_MINUTES = 10;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_SENDS_PER_HOUR = 5;
const MAX_ATTEMPTS = 5;
const HOUR_MS = 60 * 60 * 1000;

// An error with an HTTP status the controller can send straight back
class OtpError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// Keyed hash, so a leaked database does not reveal usable codes
const hashCode = (email, purpose, code) => {
  if (!process.env.OTP_SECRET) {
    throw new Error("OTP_SECRET is not defined. Check your backend/.env file.");
  }
  return crypto
    .createHmac("sha256", process.env.OTP_SECRET)
    .update(`${purpose}:${email}:${code}`)
    .digest("hex");
};

const generateCode = () =>
  String(crypto.randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0");

const deliver = async ({ email, code, purpose }) => {
  const copy = {
    signup: {
      subject: "Your KhelMandal verification code",
      reason: "create your KhelMandal account",
    },
    new_device: {
      subject: "Your KhelMandal sign-in code",
      reason: "sign in to KhelMandal from a new device",
    },
    password_reset: {
      subject: "Your KhelMandal password reset code",
      reason: "reset your KhelMandal password",
    },
  }[purpose];

  const text = `Your KhelMandal verification code is ${code}.\n\nUse it to ${copy.reason}. It expires in ${OTP_EXPIRES_MINUTES} minutes.\n\nNever share this code with anyone. If you did not request it, you can ignore this email.`;

  try {
    await sendEmail({ to: email, subject: copy.subject, text });
  } catch (error) {
    console.error(`Failed to send verification email: ${error.message}`);
    throw new OtpError(
      "We could not send the verification email. Please try again later",
      502
    );
  }
};
// Creates a code, emails it, and stores only its hash
const issueOtp = async ({ email, purpose }) => {
  const now = new Date();
  const existing = await Otp.findOne({ email, purpose });

  let sentInWindow = 1;
  let windowStartedAt = now;

  if (existing) {
    const secondsSinceLast = (now - existing.lastSentAt) / 1000;
    if (secondsSinceLast < RESEND_COOLDOWN_SECONDS) {
      throw new OtpError(
        `Please wait ${Math.ceil(
          RESEND_COOLDOWN_SECONDS - secondsSinceLast
        )} seconds before requesting another code`,
        429
      );
    }

    if (now - existing.windowStartedAt < HOUR_MS) {
      if (existing.sentInWindow >= MAX_SENDS_PER_HOUR) {
        throw new OtpError(
          "Too many codes requested. Please try again later",
          429
        );
      }
      sentInWindow = existing.sentInWindow + 1;
      windowStartedAt = existing.windowStartedAt;
    }
  }

  const code = generateCode();
  await deliver({ email, code, purpose });

  await Otp.findOneAndUpdate(
    { email, purpose },
    {
      $set: {
        codeHash: hashCode(email, purpose, code),
        attempts: 0,
        codeExpiresAt: new Date(now.getTime() + OTP_EXPIRES_MINUTES * 60 * 1000),
        lastSentAt: now,
        sentInWindow,
        windowStartedAt,
        purgeAt: new Date(windowStartedAt.getTime() + HOUR_MS),
      },
    },
    { upsert: true }
  );
};

// Checks a code. Throws OtpError if it is wrong, expired, used, or tried too often.
const verifyOtp = async ({ email, purpose, code }) => {
  // Count the attempt first, in one step, so parallel guesses cannot dodge the limit
  const otp = await Otp.findOneAndUpdate(
    {
      email,
      purpose,
      codeExpiresAt: { $gt: new Date() },
      attempts: { $lt: MAX_ATTEMPTS },
    },
    { $inc: { attempts: 1 } },
    { new: true }
  );

  if (!otp) {
    throw new OtpError(
      "This code is no longer valid. Please request a new one",
      400
    );
  }

  const expected = Buffer.from(otp.codeHash, "hex");
  const actual = Buffer.from(hashCode(email, purpose, code), "hex");

  if (
    expected.length !== actual.length ||
    !crypto.timingSafeEqual(expected, actual)
  ) {
    throw new OtpError(
      `Incorrect code. ${MAX_ATTEMPTS - otp.attempts} attempts left`,
      400
    );
  }

  // Single use: expire it now (the record stays so the hourly limit still counts)
  await Otp.updateOne(
    { _id: otp._id },
    { $set: { codeExpiresAt: new Date(0) } }
  );
};

module.exports = { issueOtp, verifyOtp, OtpError };
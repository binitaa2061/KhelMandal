// Strong-password rules. Used when signing up and when resetting a password.
// (Logging in is not checked here, so people with older passwords can still log in.)

const MIN_LENGTH = 10;
const MAX_BYTES = 72; // bcrypt only uses the first 72 bytes, so longer passwords are refused

// A few of the most commonly used passwords (compared in lower case)
const COMMON = new Set([
  "password", "password1", "password123", "passw0rd", "qwerty", "qwerty123", "qwertyuiop",
  "123456", "1234567", "12345678", "123456789", "1234567890", "111111", "000000",
  "iloveyou", "admin", "admin123", "welcome", "welcome1", "letmein", "abc123", "football",
  "futsal", "khelmandal", "nepal123", "kathmandu",
]);

// Common words that stay weak even with numbers and symbols added ("Password123!")
const COMMON_WORDS = new Set([
  "password", "passw", "qwerty", "qwertyuiop", "welcome", "admin", "letmein", "iloveyou",
  "football", "futsal", "khelmandal", "nepal", "kathmandu", "monkey", "dragon", "login",
]);

// Returns { error } with a message that says what to fix, or { ok: true }.
function checkPassword(password, { email = "", name = "" } = {}) {
  if (typeof password !== "string" || !password) {
    return { error: "Password is required" };
  }
  if (Buffer.byteLength(password, "utf8") > MAX_BYTES) {
    return { error: "Password is too long (72 characters at most)" };
  }

  const missing = [];
  if (password.length < MIN_LENGTH) missing.push(`at least ${MIN_LENGTH} characters`);
  if (!/[a-z]/.test(password)) missing.push("a lowercase letter");
  if (!/[A-Z]/.test(password)) missing.push("an uppercase letter");
  if (!/\d/.test(password)) missing.push("a number");
  if (!/[^A-Za-z0-9]/.test(password)) missing.push("a symbol (like ! @ # $)");
  if (missing.length) {
    return { error: `Password must have ${missing.join(", ")}` };
  }

  const lower = password.toLowerCase();
  const lettersOnly = lower.replace(/[^a-z]/g, "");
  if (COMMON.has(lower) || COMMON_WORDS.has(lettersOnly)) {
    return { error: "This password is too common. Please choose another" };
  }

  // Must not contain the person's own email name or name
  const parts = [String(email).split("@")[0], ...String(name).split(/\s+/)]
    .map((p) => p.toLowerCase())
    .filter((p) => p.length >= 3);
  if (parts.some((p) => lower.includes(p))) {
    return { error: "Password must not contain your name or email" };
  }

  return { ok: true };
}

module.exports = { checkPassword, MIN_LENGTH };
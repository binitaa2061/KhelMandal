// Same rules as the server (backend/utils/passwordRules.js). The server is the real
// gatekeeper; this copy only gives instant feedback while typing.
export const MIN_LENGTH = 10;

const COMMON = new Set([
  "password", "password1", "password123", "passw0rd", "qwerty", "qwerty123", "qwertyuiop",
  "123456", "1234567", "12345678", "123456789", "1234567890", "111111", "000000",
  "iloveyou", "admin", "admin123", "welcome", "welcome1", "letmein", "abc123", "football",
  "futsal", "khelmandal", "nepal123", "kathmandu",
]);
const COMMON_WORDS = new Set([
  "password", "passw", "qwerty", "qwertyuiop", "welcome", "admin", "letmein", "iloveyou",
  "football", "futsal", "khelmandal", "nepal", "kathmandu", "monkey", "dragon", "login",
]);

export function passwordChecks(pw) {
  return [
    { id: "len", label: `At least ${MIN_LENGTH} characters`, ok: pw.length >= MIN_LENGTH },
    { id: "lower", label: "A lowercase letter", ok: /[a-z]/.test(pw) },
    { id: "upper", label: "An uppercase letter", ok: /[A-Z]/.test(pw) },
    { id: "num", label: "A number", ok: /\d/.test(pw) },
    { id: "sym", label: "A symbol (like ! @ # $)", ok: /[^A-Za-z0-9]/.test(pw) },
  ];
}

// Returns a message saying what is wrong, or "" if the password is fine.
export function passwordProblem(pw, { email = "", name = "", username = "" } = {}) {
  if (!pw) return "Please choose a password";
  if (pw.length > 72) return "Password is too long (72 characters at most)";
  const missing = passwordChecks(pw).filter((c) => !c.ok);
  if (missing.length) return "Password is not strong enough yet. Follow the checklist below the box";
  const lower = pw.toLowerCase();
  if (COMMON.has(lower) || COMMON_WORDS.has(lower.replace(/[^a-z]/g, ""))) {
    return "This password is too common. Please choose another";
  }
    const parts = [email.split("@")[0], username, ...name.split(/\s+/)]
    .map((p) => p.toLowerCase())
    .filter((p) => p.length >= 3);
  if (parts.some((p) => lower.includes(p))) return "Password must not contain your name, username or email";
  return "";
}

// 0 (empty) to 4 (strong)
export function strengthLevel(pw) {
  if (!pw) return 0;
  const met = passwordChecks(pw).filter((c) => c.ok).length;
  if (met <= 2) return 1;
  if (met <= 4) return 2;
  return pw.length >= 14 ? 4 : 3;
}
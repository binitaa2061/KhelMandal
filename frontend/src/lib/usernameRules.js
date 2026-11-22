// Same rules and messages as the server (backend/utils/usernameRules.js).
const RESERVED = new Set([
  "admin", "administrator", "root", "support", "help", "khelmandal", "owner", "player",
  "moderator", "staff", "system", "official", "api", "login", "signup", "null", "undefined",
]);

// Returns a message, or "" when the username is fine.
export function usernameProblem(input) {
  const v = input.trim().toLowerCase();
  if (!v) return "Username is required.";
  if (!/^[a-z0-9_]+$/.test(v)) return "Username can only have letters, numbers and underscores.";
  if (!/^[a-z]/.test(v)) return "Username must start with a letter.";
  if (v.length < 3) return "Username must be at least 3 characters.";
  if (v.length > 20) return "Username can be 20 characters at most.";
  if (RESERVED.has(v)) return "This username is not available.";
  return "";
}
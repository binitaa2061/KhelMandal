// Username: 3-20 characters, starts with a letter, then letters, numbers or underscores.
// Stored in lower case, so "Bini_01" and "bini_01" are the same username.
const RESERVED = new Set([
  "admin", "administrator", "root", "support", "help", "khelmandal", "owner", "player",
  "moderator", "staff", "system", "official", "api", "login", "signup", "null", "undefined",
]);

// Returns { value } (lower case) or { error, field: "username" }.
function parseUsername(input) {
  const fail = (error) => ({ error, field: "username" });
  if (typeof input !== "string" || !input.trim()) return fail("Username is required.");
  const value = input.trim().toLowerCase();

  if (!/^[a-z0-9_]+$/.test(value)) {
    return fail("Username can only have letters, numbers and underscores.");
  }
  if (!/^[a-z]/.test(value)) return fail("Username must start with a letter.");
  if (value.length < 3) return fail("Username must be at least 3 characters.");
  if (value.length > 20) return fail("Username can be 20 characters at most.");
  if (RESERVED.has(value)) return fail("This username is not available.");
  return { value };
}

module.exports = { parseUsername };
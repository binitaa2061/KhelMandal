// Same rules and messages as the server (backend/utils/nameRules.js).
// Returns a message, or "" when the name is fine.
export function nameProblem(name) {
  const v = name.trim().replace(/\s+/g, " ");
  if (!v) return "Name is required.";

  const hasNumbers = /\d/.test(v);
  const hasSpecial = /[^\p{L}\p{M}\d '.\-]/u.test(v);
  if (hasNumbers && hasSpecial) return "Name cannot contain numbers or special characters.";
  if (hasNumbers) return "Name cannot contain numbers.";
  if (hasSpecial) return "Name cannot contain special characters.";

  if (!/^[\p{L}\p{M}]/u.test(v)) return "Name must start with a letter.";
  if (v.length < 2) return "Name is too short.";
  if (v.length > 60) return "Name is too long (60 characters at most).";
  return "";
}
// Same rules and messages as the server (backend/utils/contactRules.js).
// Nepali mobile numbers: 10 digits starting with 96, 97 or 98.
// Returns a message, or "" when the number is fine.
// `final` = the person finished typing (left the box or pressed a button)
export function phoneProblem(input, final = true) {
  const raw = input.trim();
  if (!raw) return final ? "Phone number is required." : "";
  if (!/^[+\d\s-]+$/.test(raw)) return "Phone number can only contain digits.";

  let digits = raw.replace(/[\s-]/g, "");
  if (digits.startsWith("+977")) digits = digits.slice(4);
  else if (digits.startsWith("977") && digits.length === 13) digits = digits.slice(3);

  if (/^9[678]\d{8}$/.test(digits)) return "";
  // While typing, only complain once 10 digits are there or the start is already wrong
  const startsWrong = digits.length >= 2 && !/^9[678]/.test(digits);
  if (final || digits.length >= 10 || startsWrong) {
    return "Enter a valid Nepali mobile number.";
  }
  return "";
}
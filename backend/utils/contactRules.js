// Rules for the contact details a player enters when booking.
// Phone numbers are Nepali mobile numbers for now.

// Letters (any language) and single spaces only, no digits or symbols
const NAME_PATTERN = /^[\p{L}\p{M}]+(?: [\p{L}\p{M}]+)*$/u;

// Returns { value } with the cleaned name, or { error } with a message to show
const validateContactName = (input) => {
  if (typeof input !== "string" || input.trim() === "") {
    return { error: "Name is required." };
  }
  const name = input.trim().replace(/\s+/g, " ");
  if (/\d/.test(name)) return { error: "Name cannot contain numbers." };
  if (!NAME_PATTERN.test(name)) {
    return { error: "Name cannot contain special characters." };
  }
  if (name.length < 2 || name.length > 60) {
    return { error: "Name must be 2 to 60 characters." };
  }
  return { value: name };
};

// Nepali mobile numbers: 10 digits starting with 96, 97 or 98.
// Accepts spaces/dashes and an optional +977 or 977 prefix.
// Returns { value: "98XXXXXXXX" } or { error }
const validateNepalPhone = (input) => {
  if (typeof input !== "string" || input.trim() === "") {
    return { error: "Phone number is required." };
  }
  if (!/^[+\d\s-]+$/.test(input.trim())) {
    return { error: "Phone number can only contain digits." };
  }
  let digits = input.replace(/[\s-]/g, "");
  if (digits.startsWith("+977")) digits = digits.slice(4);
  else if (digits.startsWith("977") && digits.length === 13) digits = digits.slice(3);

  if (!/^9[678]\d{8}$/.test(digits)) {
    return {
      error: "Enter a valid mobile number (10 digits, starting with 96, 97 or 98).",
    };
  }
  return { value: digits };
};

module.exports = { validateContactName, validateNepalPhone };
const { parsePhoneNumberFromString } = require("libphonenumber-js");

const INVALID_EMAIL_MESSAGE =
  "Invalid email address. Please check it and try again (example: name@example.com)";
const INVALID_PHONE_MESSAGE =
  "Invalid phone number. Include the country code, e.g. +9779812345678";

// Requires: characters@domain.tld, where the domain has valid parts
// separated by dots and ends in a letters-only extension of 2+ characters.
// So "abc", "abc@", "abc@gmail" and "abc@.com" are all rejected.
const EMAIL_PATTERN =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;

const isValidEmail = (email) => {
  if (typeof email !== "string" || email.length > 254) return false;
  const local = email.split("@")[0];
  if (
    local.length > 64 ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..")
  ) {
    return false;
  }
  return EMAIL_PATTERN.test(email);
};

// Returns { value } with the cleaned (trimmed, lowercase) email, or { error }
const parseEmail = (input) => {
  if (typeof input !== "string" || !input.trim()) {
    return { error: "Email is required" };
  }
  const email = input.trim().toLowerCase();
  if (!isValidEmail(email)) {
    return { error: INVALID_EMAIL_MESSAGE };
  }
  return { value: email };
};

// The phone number is optional. Returns { value } (undefined if not given),
// or { error }. A valid number is converted to the standard format (E.164).
const parsePhone = (input) => {
  if (
    input === undefined ||
    input === null ||
    (typeof input === "string" && !input.trim())
  ) {
    return { value: undefined };
  }

  if (typeof input !== "string") {
    return { error: INVALID_PHONE_MESSAGE };
  }

  const raw = input.trim();
  if (!raw.startsWith("+")) {
    return {
      error: "Phone number must start with the country code, e.g. +977...",
    };
  }

  const phone = parsePhoneNumberFromString(raw);
  if (!phone || !phone.isValid()) {
    return { error: INVALID_PHONE_MESSAGE };
  }

  return { value: phone.number };
};

module.exports = { isValidEmail, parseEmail, parsePhone };
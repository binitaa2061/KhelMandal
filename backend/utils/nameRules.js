// Rules for a person's full name: letters (any language), spaces, apostrophes, dots and hyphens.
// Numbers and other symbols are refused. The same messages are used on the website.
const LETTERS_ONLY = /^[\p{L}\p{M}][\p{L}\p{M} '.\-]*$/u;

// Returns { value } (cleaned name) or { error, field: "name" }.
function parseName(input) {
  const fail = (error) => ({ error, field: "name" });
  if (typeof input !== "string") return fail("Name is required.");
  const value = input.trim().replace(/\s+/g, " ");
  if (!value) return fail("Name is required.");

  const hasNumbers = /\d/.test(value);
  const hasSpecial = /[^\p{L}\p{M}\d '.\-]/u.test(value);
  if (hasNumbers && hasSpecial) return fail("Name cannot contain numbers or special characters.");
  if (hasNumbers) return fail("Name cannot contain numbers.");
  if (hasSpecial) return fail("Name cannot contain special characters.");

  if (!LETTERS_ONLY.test(value)) return fail("Name must start with a letter.");
  if (value.length < 2) return fail("Name is too short.");
  if (value.length > 60) return fail("Name is too long (60 characters at most).");
  return { value };
}

module.exports = { parseName };
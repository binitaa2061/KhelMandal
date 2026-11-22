// A real-looking email: name@domain.tld. Numbers alone ("12345") are not an email.
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

// Returns a message, or "" when the email looks valid.
export function emailProblem(email) {
  const v = email.trim();
  if (!v) return "Email is required.";
  if (v.length > 254 || !EMAIL.test(v) || v.includes("..")) {
    return "Enter a valid email address, like name@example.com.";
  }
  return "";
}

// "bini@gmail.com" -> "b***@gmail.com"
export function maskEmail(email) {
  const [name = "", domain = ""] = String(email).split("@");
  return `${name.slice(0, 1)}***@${domain}`;
}
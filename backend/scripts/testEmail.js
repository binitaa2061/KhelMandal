require("dotenv").config();
const { sendEmail } = require("../services/emailService");

const to = process.argv[2];

if (!to) {
  console.error("Usage: node scripts/testEmail.js <email-address>");
  process.exit(1);
}

sendEmail({
  to,
  subject: "KhelMandal test email",
  text: "If you can read this, email sending from KhelMandal works.",
})
  .then(() => console.log(`Test email sent to ${to}`))
  .catch((error) => {
    console.error(`Failed: ${error.message}`);
    process.exitCode = 1;
  });
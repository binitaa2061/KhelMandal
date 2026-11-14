const nodemailer = require("nodemailer");

let transporter;

// Created on first use, so the server still starts if email isn't configured yet
const getTransporter = () => {
  if (!transporter) {
    const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS } = process.env;

    if (!EMAIL_HOST || !EMAIL_PORT || !EMAIL_USER || !EMAIL_PASS) {
      throw new Error(
        "Email settings are missing. Check EMAIL_HOST, EMAIL_PORT, EMAIL_USER and EMAIL_PASS in backend/.env"
      );
    }

    transporter = nodemailer.createTransport({
      host: EMAIL_HOST,
      port: Number(EMAIL_PORT),
      secure: Number(EMAIL_PORT) === 465, // 465 = direct TLS, 587 = STARTTLS
      auth: { user: EMAIL_USER, pass: EMAIL_PASS },
    });
  }
  return transporter;
};

const sendEmail = async ({ to, subject, text }) => {
  await getTransporter().sendMail({
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to,
    subject,
    text,
  });
};

module.exports = { sendEmail };
// config/mailer.js
// Centralized nodemailer transporter for verification & password reset emails.
// In development, if SMTP credentials are not set, emails are logged to console
// instead of actually being sent, so the app remains fully testable offline.

const nodemailer = require('nodemailer');
require('dotenv').config();

const hasSmtpConfig = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD;

let transporter;

if (hasSmtpConfig) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD
    }
  });
} else {
  // Fallback "console transport" for local development/testing
  transporter = {
    sendMail: async (options) => {
      console.log('\n📧 [DEV MODE] Email not actually sent (no SMTP configured).');
      console.log('To:', options.to);
      console.log('Subject:', options.subject);
      console.log('Body:', options.text || options.html);
      console.log('---\n');
      return { messageId: 'dev-mode-no-smtp' };
    }
  };
}

async function sendMail({ to, subject, text, html }) {
  return transporter.sendMail({
    from: process.env.EMAIL_FROM || 'no-reply@example.com',
    to,
    subject,
    text,
    html
  });
}

module.exports = { sendMail };

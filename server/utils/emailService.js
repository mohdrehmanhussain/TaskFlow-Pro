const nodemailer = require('nodemailer');

const getTransporter = () => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = getTransporter();
  const from = process.env.SMTP_FROM || 'TaskFlow Pro <noreply@taskflowpro.app>';

  if (!transporter) {
    console.log('\n[Email Dev Fallback]');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Text: ${text || ''}\n`);
    return { delivered: false, mode: 'console' };
  }

  await transporter.sendMail({ from, to, subject, text, html });
  return { delivered: true, mode: 'smtp' };
};

module.exports = { sendEmail };

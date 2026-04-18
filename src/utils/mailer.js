const nodemailer = require('nodemailer');

const smtpConfigured = () =>
  !!(
    process.env.SMTP_HOST &&
    process.env.SMTP_PORT &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS &&
    process.env.MAIL_FROM
  );

const getTransporter = () => {
  if (!smtpConfigured()) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: String(process.env.SMTP_SECURE || 'false') === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const sendEmail = async ({ to, subject, text, html, attachments }) => {
  const transporter = getTransporter();
  if (!transporter) {
    console.error('sendEmail failed: SMTP is not configured');
    console.error('SMTP_HOST=', process.env.SMTP_HOST);
    console.error('SMTP_PORT=', process.env.SMTP_PORT);
    console.error('SMTP_USER=', process.env.SMTP_USER ? 'configured' : 'missing');
    console.error('MAIL_FROM=', process.env.MAIL_FROM);
    return { sent: false, reason: 'smtp_not_configured' };
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to,
      subject,
      text,
      html,
      attachments,
    });
    return { sent: true, info };
  } catch (error) {
    console.error('sendEmail failed:', error?.message || error);
    return {
      sent: false,
      reason: error?.message || 'send_failed',
      error: error?.toString?.() || error,
    };
  }
};

const verifySMTP = async () => {
  const transporter = getTransporter();
  if (!transporter) {
    return { success: false, reason: 'smtp_not_configured' };
  }

  try {
    await transporter.verify();
    return { success: true };
  } catch (error) {
    return { success: false, reason: error?.message || 'smtp_verify_failed', error: error?.toString?.() || error };
  }
};

module.exports = {
  sendEmail,
  smtpConfigured,
  verifySMTP,
};

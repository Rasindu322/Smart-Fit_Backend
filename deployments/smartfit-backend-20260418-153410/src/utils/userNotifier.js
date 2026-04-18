const Notification = require('../models/notificationModel');
const { sendEmail } = require('./mailer');

const notifyUser = async ({
  user,
  message,
  type = 'info',
  priority = 2,
  meta = {},
  emailSubject,
  attachments,
}) => {
  if (!user?._id) return { notificationCreated: false, emailSent: false, reason: 'user_missing' };

  await Notification.create({
    userId: user._id,
    type,
    message,
    priority,
    meta,
  });

  if (!user?.email) {
    return { notificationCreated: true, emailSent: false, reason: 'user_email_missing' };
  }

  try {
    console.log(`notifyUser: sending email to ${user.email}`);
    const emailText = `${message}\n\nPlease find the attached PDF.`;
    const emailHtml = `<p>${message}</p><p>Please find the attached PDF.</p>`;
    const result = await sendEmail({
      to: user.email,
      subject: emailSubject || 'smart-fit notification',
      text: emailText,
      html: emailHtml,
      attachments,
    });
    if (!result.sent) {
      console.error('notifyUser email not sent:', result.reason);
      return { notificationCreated: true, emailSent: false, emailResult: result };
    }
    return { notificationCreated: true, emailSent: true, emailResult: result };
  } catch (error) {
    console.error('notifyUser email failed:', error?.message || error);
    return {
      notificationCreated: true,
      emailSent: false,
      reason: error?.message || 'email_send_exception',
      error: error?.toString?.() || error,
    };
  }
};

module.exports = { notifyUser };

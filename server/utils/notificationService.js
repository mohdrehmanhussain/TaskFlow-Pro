const Notification = require('../models/Notification');

const createNotification = async ({
  io,
  recipient,
  actor = null,
  type = 'system',
  title,
  message,
  link = '/notifications',
  project = null,
  task = null,
}) => {
  try {
    if (!recipient) return null;
    if (actor && recipient.toString() === actor.toString()) {
      return null; // Don't notify user about their own action
    }

    const notification = await Notification.create({
      recipient,
      actor,
      type,
      title,
      message,
      link,
      project,
      task,
    });

    const populated = await Notification.findById(notification._id)
      .populate('actor', 'name email avatar avatarColor')
      .populate('project', 'name key color')
      .populate('task', 'title taskKey');

    if (io) {
      io.to(`user:${recipient.toString()}`).emit('notification:new', populated);
    }

    return populated;
  } catch (err) {
    console.error('[Notification] Failed to create notification:', err.message);
    return null;
  }
};

const notifyMany = async ({ io, recipients = [], ...payload }) => {
  const uniqueIds = [...new Set(recipients.filter(Boolean).map((id) => id.toString()))];
  return Promise.all(
    uniqueIds.map((recipient) => createNotification({ io, recipient, ...payload }))
  );
};

module.exports = { createNotification, notifyMany };

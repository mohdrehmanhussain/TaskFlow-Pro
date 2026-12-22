const ActivityLog = require('../models/ActivityLog');

const logActivity = async ({
  io,
  project = null,
  task = null,
  actor,
  action,
  entityType = 'system',
  entityId = null,
  description,
  metadata = {},
}) => {
  try {
    const entry = await ActivityLog.create({
      project,
      task,
      actor,
      action,
      entityType,
      entityId,
      description,
      metadata,
    });

    const populated = await ActivityLog.findById(entry._id)
      .populate('actor', 'name email avatar avatarColor role jobTitle')
      .populate('project', 'name key color')
      .populate('task', 'title taskKey status');

    if (io) {
      io.emit('activity:new', populated);
      if (project) {
        io.to(`project:${project.toString()}`).emit('project:activity', populated);
      }
    }

    return populated;
  } catch (err) {
    console.error('[ActivityLog] Error logging activity:', err.message);
    return null;
  }
};

module.exports = { logActivity };

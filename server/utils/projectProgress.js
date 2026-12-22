const Project = require('../models/Project');
const Task = require('../models/Task');

const recalculateProjectProgress = async (projectId, io = null) => {
  const [totalTasks, completedTasks] = await Promise.all([
    Task.countDocuments({ project: projectId }),
    Task.countDocuments({ project: projectId, status: 'completed' }),
  ]);

  const progress = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  const project = await Project.findByIdAndUpdate(
    projectId,
    { progress },
    { new: true }
  ).select('_id name key progress status');

  if (io && project) {
    const payload = {
      projectId: project._id.toString(),
      progress: project.progress,
      totalTasks,
      completedTasks,
    };
    io.to(`project:${project._id.toString()}`).emit('project:progress', payload);
    io.emit('dashboard:refresh', { reason: 'progress_updated', projectId: project._id.toString() });
  }

  return { progress, totalTasks, completedTasks };
};

module.exports = { recalculateProjectProgress };

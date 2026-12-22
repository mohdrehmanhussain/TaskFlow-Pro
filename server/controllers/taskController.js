const fs = require('fs');
const path = require('path');
const Task = require('../models/Task');
const Project = require('../models/Project');
const Comment = require('../models/Comment');
const { canAccessProject } = require('../middleware/auth');
const { recalculateProjectProgress } = require('../utils/projectProgress');
const { logActivity } = require('../utils/activityLogger');
const { notifyMany } = require('../utils/notificationService');
const { escapeRegex } = require('../utils/validation');

const STATUS_LABELS = {
  todo: 'To Do',
  in_progress: 'In Progress',
  review: 'Under Review',
  completed: 'Completed',
};

const populateTask = (query) =>
  query
    .populate('project', 'name key color manager owner status')
    .populate('assignees', 'name email avatar avatarColor jobTitle isOnline')
    .populate('reporter', 'name email avatar avatarColor jobTitle')
    .populate('attachments.uploadedBy', 'name email avatar');

const getAccessibleProjectIds = async (user) => {
  if (user.role === 'admin') {
    return Project.find({}).distinct('_id');
  }
  return Project.find({
    $or: [{ owner: user._id }, { manager: user._id }, { members: user._id }],
  }).distinct('_id');
};

// @desc    Get tasks with filtering, search, and sorting
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res, next) => {
  try {
    const {
      projectId,
      status,
      priority,
      assignee,
      search,
      sort = 'order',
      month,
      year,
      due,
    } = req.query;

    const filter = {};
    const accessibleIds = await getAccessibleProjectIds(req.user);

    if (projectId && projectId !== 'all') {
      const allowed = accessibleIds.some((id) => id.toString() === projectId.toString());
      if (!allowed) {
        return res.status(403).json({ success: false, message: 'Access denied to this project.' });
      }
      filter.project = projectId;
    } else {
      filter.project = { $in: accessibleIds };
    }

    if (status && status !== 'all') {
      filter.status = status;
    }
    if (priority && priority !== 'all') {
      filter.priority = priority;
    }
    if (assignee && assignee !== 'all') {
      filter.assignees = assignee === 'me' ? req.user._id : assignee;
    }
    if (due === 'overdue') {
      filter.dueDate = { $lt: new Date(), $ne: null };
      filter.status = { $ne: 'completed' };
    } else if (due === 'today') {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setHours(23, 59, 59, 999);
      filter.dueDate = { $gte: start, $lte: end };
    } else if (month && year) {
      const start = new Date(Number(year), Number(month) - 1, 1);
      const end = new Date(Number(year), Number(month), 0, 23, 59, 59, 999);
      filter.dueDate = { $gte: start, $lte: end };
    }

    if (search && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: rx }, { description: rx }, { taskKey: rx }, { tags: rx }];
    }

    let sortSpec = { order: 1, createdAt: -1 };
    if (sort === 'dueDate') sortSpec = { dueDate: 1, createdAt: -1 };
    else if (sort === '-dueDate') sortSpec = { dueDate: -1 };
    else if (sort === 'createdAt') sortSpec = { createdAt: -1 };
    else if (sort === 'title') sortSpec = { title: 1 };

    let tasks = await populateTask(Task.find(filter).sort(sortSpec)).lean();

    if (sort === 'priority') {
      const weight = { critical: 0, high: 1, medium: 2, low: 3 };
      tasks = tasks.sort((a, b) => (weight[a.priority] ?? 4) - (weight[b.priority] ?? 4));
    }

    res.json({ success: true, tasks });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single task details
// @route   GET /api/tasks/:id
// @access  Private
const getTaskById = async (req, res, next) => {
  try {
    const task = await populateTask(Task.findById(req.params.id));
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const project = await Project.findById(task.project._id || task.project);
    if (!canAccessProject(project, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied to this task.' });
    }

    res.json({ success: true, task });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res, next) => {
  try {
    const {
      project: projectId,
      title,
      description,
      status = 'todo',
      priority = 'medium',
      assignees = [],
      dueDate,
      estimatedHours = 0,
      labels = [],
      tags = [],
    } = req.body;

    if (!projectId) {
      return res.status(400).json({ success: false, message: 'Please select a project for this task.' });
    }
    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Task title is required.' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    if (!canAccessProject(project, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied to this project.' });
    }

    // Increment project task counter atomically
    const updatedProject = await Project.findByIdAndUpdate(
      projectId,
      { $inc: { taskCounter: 1 } },
      { new: true }
    );
    const taskKey = `${updatedProject.key}-${updatedProject.taskCounter}`;

    const lastTask = await Task.findOne({ project: projectId, status }).sort({ order: -1 }).select('order');
    const order = lastTask ? lastTask.order + 1 : 0;

    const cleanAssignees = [...new Set((Array.isArray(assignees) ? assignees : []).filter(Boolean))];

    const task = await Task.create({
      project: projectId,
      taskKey,
      title: title.trim(),
      description: description?.trim() || '',
      status,
      priority,
      assignees: cleanAssignees,
      reporter: req.user._id,
      dueDate: dueDate || null,
      estimatedHours: Number(estimatedHours) || 0,
      labels: Array.isArray(labels) ? labels.filter((l) => l && l.name) : [],
      tags: Array.isArray(tags) ? tags.filter(Boolean).map((t) => String(t).trim()) : [],
      order,
      completedAt: status === 'completed' ? new Date() : null,
    });

    const io = req.app.get('io');
    const populated = await populateTask(Task.findById(task._id));

    await recalculateProjectProgress(projectId, io);

    await logActivity({
      io,
      project: projectId,
      task: task._id,
      actor: req.user._id,
      action: 'task_created',
      entityType: 'task',
      entityId: task._id,
      description: `${req.user.name} created task ${taskKey}: "${task.title}"`,
    });

    if (cleanAssignees.length > 0) {
      await notifyMany({
        io,
        recipients: cleanAssignees,
        actor: req.user._id,
        type: 'task_assigned',
        title: 'New Task Assigned',
        message: `${req.user.name} assigned you to "${task.title}" (${taskKey})`,
        link: `/projects/${projectId}?task=${task._id}`,
        project: projectId,
        task: task._id,
      });
    }

    if (io) {
      io.to(`project:${projectId.toString()}`).emit('task:created', populated);
      io.emit('task:created', populated);
    }

    res.status(201).json({
      success: true,
      message: 'Task created successfully.',
      task: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update task details
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const project = await Project.findById(task.project);
    if (!canAccessProject(project, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied to this task.' });
    }

    const prevStatus = task.status;
    const prevAssignees = new Set(task.assignees.map((a) => a.toString()));

    const editable = [
      'title',
      'description',
      'status',
      'priority',
      'assignees',
      'dueDate',
      'estimatedHours',
      'labels',
      'tags',
      'order',
    ];
    editable.forEach((field) => {
      if (req.body[field] !== undefined) {
        task[field] = req.body[field];
      }
    });

    if (task.status === 'completed' && prevStatus !== 'completed') {
      task.completedAt = new Date();
    } else if (task.status !== 'completed') {
      task.completedAt = null;
    }

    await task.save();
    const io = req.app.get('io');
    const populated = await populateTask(Task.findById(task._id));

    await recalculateProjectProgress(task.project, io);

    const statusChanged = prevStatus !== task.status;
    const desc = statusChanged
      ? `${req.user.name} moved ${task.taskKey} to ${STATUS_LABELS[task.status] || task.status}`
      : `${req.user.name} updated task ${task.taskKey}: "${task.title}"`;

    await logActivity({
      io,
      project: task.project,
      task: task._id,
      actor: req.user._id,
      action: statusChanged ? 'task_status_changed' : 'task_updated',
      entityType: 'task',
      entityId: task._id,
      description: desc,
      metadata: statusChanged ? { from: prevStatus, to: task.status } : {},
    });

    // Notify newly added assignees
    const newAssignees = task.assignees
      .map((a) => a.toString())
      .filter((id) => !prevAssignees.has(id));

    if (newAssignees.length > 0) {
      await notifyMany({
        io,
        recipients: newAssignees,
        actor: req.user._id,
        type: 'task_assigned',
        title: 'Task Assigned to You',
        message: `${req.user.name} assigned you to "${task.title}" (${task.taskKey})`,
        link: `/projects/${task.project}?task=${task._id}`,
        project: task.project,
        task: task._id,
      });
    }

    // Notify on completion
    if (statusChanged && task.status === 'completed') {
      const notifyIds = [
        project.manager,
        task.reporter,
        ...task.assignees,
      ].filter(Boolean);
      await notifyMany({
        io,
        recipients: notifyIds,
        actor: req.user._id,
        type: 'task_completed',
        title: 'Task Completed',
        message: `${req.user.name} completed "${task.title}" (${task.taskKey})`,
        link: `/projects/${task.project}?task=${task._id}`,
        project: task.project,
        task: task._id,
      });
    }

    if (io) {
      io.to(`project:${task.project.toString()}`).emit('task:updated', populated);
      io.emit('task:updated', populated);
    }

    res.json({
      success: true,
      message: 'Task updated successfully.',
      task: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Move/reorder a task between Kanban columns
// @route   PATCH /api/tasks/:id/move
// @access  Private
const moveTask = async (req, res, next) => {
  try {
    const { status, order } = req.body;
    if (!['todo', 'in_progress', 'review', 'completed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid Kanban column status.' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const project = await Project.findById(task.project);
    if (!canAccessProject(project, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied to this task.' });
    }

    const prevStatus = task.status;
    task.status = status;
    if (typeof order === 'number') {
      task.order = order;
    }
    if (status === 'completed' && prevStatus !== 'completed') {
      task.completedAt = new Date();
    } else if (status !== 'completed') {
      task.completedAt = null;
    }
    await task.save();

    // Normalize column order
    const columnTasks = await Task.find({ project: task.project, status }).sort({ order: 1, updatedAt: -1 });
    const bulkOps = columnTasks.map((t, idx) => ({
      updateOne: {
        filter: { _id: t._id },
        update: { order: idx },
      },
    }));
    if (bulkOps.length > 0) {
      await Task.bulkWrite(bulkOps);
    }

    const io = req.app.get('io');
    const populated = await populateTask(Task.findById(task._id));
    await recalculateProjectProgress(task.project, io);

    if (prevStatus !== status) {
      await logActivity({
        io,
        project: task.project,
        task: task._id,
        actor: req.user._id,
        action: 'task_moved',
        entityType: 'task',
        entityId: task._id,
        description: `${req.user.name} moved ${task.taskKey} from ${STATUS_LABELS[prevStatus]} to ${STATUS_LABELS[status]}`,
        metadata: { from: prevStatus, to: status },
      });

      if (status === 'completed') {
        await notifyMany({
          io,
          recipients: [project.manager, task.reporter, ...task.assignees],
          actor: req.user._id,
          type: 'task_completed',
          title: 'Task Completed',
          message: `${req.user.name} completed "${task.title}" (${task.taskKey})`,
          link: `/projects/${task.project}?task=${task._id}`,
          project: task.project,
          task: task._id,
        });
      }
    }

    if (io) {
      io.to(`project:${task.project.toString()}`).emit('task:moved', populated);
      io.emit('task:moved', populated);
    }

    res.json({
      success: true,
      message: `Task moved to ${STATUS_LABELS[status]}.`,
      task: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const project = await Project.findById(task.project);
    if (!canAccessProject(project, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied to this task.' });
    }

    // Remove attachment files from disk
    for (const att of task.attachments || []) {
      if (att.url && att.url.startsWith('/uploads/attachments/')) {
        const filePath = path.join(__dirname, '..', att.url);
        if (fs.existsSync(filePath)) fs.unlink(filePath, () => {});
      }
    }

    await Comment.deleteMany({ task: task._id });
    await Task.findByIdAndDelete(task._id);

    const io = req.app.get('io');
    await recalculateProjectProgress(task.project, io);

    await logActivity({
      io,
      project: task.project,
      actor: req.user._id,
      action: 'task_deleted',
      entityType: 'task',
      description: `${req.user.name} deleted task ${task.taskKey}: "${task.title}"`,
    });

    if (io) {
      io.to(`project:${task.project.toString()}`).emit('task:deleted', {
        taskId: task._id.toString(),
        projectId: task.project.toString(),
      });
      io.emit('task:deleted', {
        taskId: task._id.toString(),
        projectId: task.project.toString(),
      });
    }

    res.json({ success: true, message: 'Task deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload attachment to a task
// @route   POST /api/tasks/:id/attachments
// @access  Private
const addAttachment = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select a file to upload.' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const project = await Project.findById(task.project);
    if (!canAccessProject(project, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const attachment = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      url: `/uploads/attachments/${req.file.filename}`,
      uploadedBy: req.user._id,
    };

    task.attachments.push(attachment);
    await task.save();

    const populated = await populateTask(Task.findById(task._id));
    const io = req.app.get('io');

    if (io) {
      io.to(`project:${task.project.toString()}`).emit('task:updated', populated);
    }

    res.status(201).json({
      success: true,
      message: 'Attachment uploaded.',
      task: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete attachment from a task
// @route   DELETE /api/tasks/:id/attachments/:attachmentId
// @access  Private
const deleteAttachment = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const project = await Project.findById(task.project);
    if (!canAccessProject(project, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const att = task.attachments.id(req.params.attachmentId);
    if (!att) {
      return res.status(404).json({ success: false, message: 'Attachment not found.' });
    }

    if (att.url && att.url.startsWith('/uploads/attachments/')) {
      const filePath = path.join(__dirname, '..', att.url);
      if (fs.existsSync(filePath)) fs.unlink(filePath, () => {});
    }

    att.deleteOne();
    await task.save();

    const populated = await populateTask(Task.findById(task._id));
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${task.project.toString()}`).emit('task:updated', populated);
    }

    res.json({ success: true, message: 'Attachment removed.', task: populated });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  moveTask,
  deleteTask,
  addAttachment,
  deleteAttachment,
};

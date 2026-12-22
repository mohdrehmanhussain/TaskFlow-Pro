const Comment = require('../models/Comment');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { canAccessProject } = require('../middleware/auth');
const { logActivity } = require('../utils/activityLogger');
const { notifyMany } = require('../utils/notificationService');

// Build nested comment threads (supports replies)
const buildCommentTree = (comments) => {
  const map = new Map();
  const roots = [];

  comments.forEach((c) => {
    map.set(c._id.toString(), { ...c, replies: [] });
  });

  comments.forEach((c) => {
    const node = map.get(c._id.toString());
    if (c.parentComment && map.has(c.parentComment.toString())) {
      map.get(c.parentComment.toString()).replies.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
};

// @desc    Get comments for a task (nested)
// @route   GET /api/comments/task/:taskId
// @access  Private
const getTaskComments = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const project = await Project.findById(task.project);
    if (!canAccessProject(project, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const flat = await Comment.find({ task: task._id })
      .populate('author', 'name email avatar avatarColor jobTitle role isOnline')
      .sort({ createdAt: 1 })
      .lean();

    res.json({
      success: true,
      comments: buildCommentTree(flat),
      total: flat.length,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a comment or reply on a task
// @route   POST /api/comments/task/:taskId
// @access  Private
const createComment = async (req, res, next) => {
  try {
    const { content, parentComment = null } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Comment cannot be empty.' });
    }

    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const project = await Project.findById(task.project);
    if (!canAccessProject(project, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    let parentDoc = null;
    if (parentComment) {
      parentDoc = await Comment.findById(parentComment);
      if (!parentDoc || parentDoc.task.toString() !== task._id.toString()) {
        return res.status(400).json({ success: false, message: 'Invalid parent comment.' });
      }
    }

    const comment = await Comment.create({
      task: task._id,
      project: task.project,
      author: req.user._id,
      content: content.trim(),
      parentComment: parentDoc ? parentDoc._id : null,
    });

    const totalComments = await Comment.countDocuments({ task: task._id });
    task.commentCount = totalComments;
    await task.save({ validateBeforeSave: false });

    const populated = await Comment.findById(comment._id)
      .populate('author', 'name email avatar avatarColor jobTitle role isOnline')
      .lean();

    const io = req.app.get('io');

    await logActivity({
      io,
      project: task.project,
      task: task._id,
      actor: req.user._id,
      action: parentDoc ? 'comment_replied' : 'comment_added',
      entityType: 'comment',
      entityId: comment._id,
      description: `${req.user.name} ${parentDoc ? 'replied on' : 'commented on'} ${task.taskKey}`,
    });

    // Notify task assignees, reporter, and parent comment author
    const recipients = [
      task.reporter,
      ...task.assignees,
      parentDoc ? parentDoc.author : null,
    ].filter(Boolean);

    await notifyMany({
      io,
      recipients,
      actor: req.user._id,
      type: parentDoc ? 'comment_reply' : 'comment_added',
      title: parentDoc ? 'New Reply to Comment' : 'New Comment on Task',
      message: `${req.user.name}: "${content.trim().slice(0, 90)}" on ${task.taskKey}`,
      link: `/projects/${task.project}?task=${task._id}`,
      project: task.project,
      task: task._id,
    });

    if (io) {
      const payload = { ...populated, replies: [], commentCount: totalComments };
      io.to(`project:${task.project.toString()}`).emit('comment:new', payload);
      io.to(`task:${task._id.toString()}`).emit('comment:new', payload);
    }

    res.status(201).json({
      success: true,
      message: parentDoc ? 'Reply posted.' : 'Comment posted.',
      comment: { ...populated, replies: [] },
      commentCount: totalComments,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update own comment
// @route   PUT /api/comments/:id
// @access  Private
const updateComment = async (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Comment cannot be empty.' });
    }

    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found.' });
    }
    if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'You can only edit your own comments.' });
    }

    comment.content = content.trim();
    comment.edited = true;
    comment.editedAt = new Date();
    await comment.save();

    const populated = await Comment.findById(comment._id)
      .populate('author', 'name email avatar avatarColor jobTitle role isOnline')
      .lean();

    const io = req.app.get('io');
    if (io) {
      io.to(`task:${comment.task.toString()}`).emit('comment:updated', populated);
      io.to(`project:${comment.project.toString()}`).emit('comment:updated', populated);
    }

    res.json({ success: true, message: 'Comment updated.', comment: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete own comment (and its replies)
// @route   DELETE /api/comments/:id
// @access  Private
const deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found.' });
    }
    if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'You can only delete your own comments.' });
    }

    await Comment.deleteMany({
      $or: [{ _id: comment._id }, { parentComment: comment._id }],
    });

    const totalComments = await Comment.countDocuments({ task: comment.task });
    await Task.findByIdAndUpdate(comment.task, { commentCount: totalComments });

    const io = req.app.get('io');
    if (io) {
      io.to(`task:${comment.task.toString()}`).emit('comment:deleted', {
        commentId: comment._id.toString(),
        taskId: comment.task.toString(),
        commentCount: totalComments,
      });
      io.to(`project:${comment.project.toString()}`).emit('comment:deleted', {
        commentId: comment._id.toString(),
        taskId: comment.task.toString(),
        commentCount: totalComments,
      });
    }

    res.json({
      success: true,
      message: 'Comment deleted.',
      commentCount: totalComments,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTaskComments,
  createComment,
  updateComment,
  deleteComment,
};

const Project = require('../models/Project');
const Task = require('../models/Task');
const Comment = require('../models/Comment');
const TeamMembership = require('../models/TeamMembership');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const { canAccessProject, canManageProject } = require('../middleware/auth');
const { logActivity } = require('../utils/activityLogger');
const { createNotification } = require('../utils/notificationService');
const { escapeRegex } = require('../utils/validation');

const populateProject = (query) =>
  query
    .populate('owner', 'name email avatar avatarColor role jobTitle isOnline')
    .populate('manager', 'name email avatar avatarColor role jobTitle isOnline')
    .populate('members', 'name email avatar avatarColor role jobTitle isOnline');

// @desc    Get all projects accessible by current user
// @route   GET /api/projects
// @access  Private
const getProjects = async (req, res, next) => {
  try {
    const { search, status, priority, sort = '-updatedAt' } = req.query;
    const filter = {};

    if (req.user.role !== 'admin') {
      filter.$or = [
        { owner: req.user._id },
        { manager: req.user._id },
        { members: req.user._id },
      ];
    }

    if (status && status !== 'all') {
      filter.status = status;
    }
    if (priority && priority !== 'all') {
      filter.priority = priority;
    }
    if (search && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      const searchCond = [{ name: rx }, { description: rx }, { key: rx }, { category: rx }];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchCond }];
        delete filter.$or;
      } else {
        filter.$or = searchCond;
      }
    }

    const sortMap = {
      '-updatedAt': { updatedAt: -1 },
      '-createdAt': { createdAt: -1 },
      deadline: { deadline: 1 },
      name: { name: 1 },
      progress: { progress: -1 },
    };

    const projects = await populateProject(
      Project.find(filter).sort(sortMap[sort] || { updatedAt: -1 })
    ).lean();

    const projectIds = projects.map((p) => p._id);
    const taskStats = await Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      {
        $group: {
          _id: '$project',
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
          review: { $sum: { $cond: [{ $eq: ['$status', 'review'] }, 1, 0] } },
          todo: { $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] } },
          overdue: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ['$status', 'completed'] },
                    { $ne: ['$dueDate', null] },
                    { $lt: ['$dueDate', new Date()] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    const statsMap = new Map(taskStats.map((s) => [s._id.toString(), s]));
    const enriched = projects.map((p) => {
      const s = statsMap.get(p._id.toString()) || {
        total: 0,
        completed: 0,
        inProgress: 0,
        review: 0,
        todo: 0,
        overdue: 0,
      };
      return {
        ...p,
        taskStats: s,
        progress: s.total === 0 ? p.progress || 0 : Math.round((s.completed / s.total) * 100),
      };
    });

    res.json({ success: true, projects: enriched });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single project details with tasks summary & activity timeline
// @route   GET /api/projects/:id
// @access  Private
const getProjectById = async (req, res, next) => {
  try {
    const project = await populateProject(Project.findById(req.params.id)).lean();
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    if (!canAccessProject(project, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied to this project.' });
    }

    const [tasks, activities, memberships] = await Promise.all([
      Task.find({ project: project._id })
        .populate('assignees', 'name email avatar avatarColor jobTitle isOnline')
        .populate('reporter', 'name email avatar avatarColor')
        .sort({ order: 1, createdAt: -1 })
        .lean(),
      ActivityLog.find({ project: project._id })
        .populate('actor', 'name email avatar avatarColor jobTitle')
        .populate('task', 'title taskKey')
        .sort({ createdAt: -1 })
        .limit(40)
        .lean(),
      TeamMembership.find({ project: project._id, status: { $ne: 'removed' } })
        .populate('user', 'name email avatar avatarColor role jobTitle department isOnline lastSeen')
        .lean(),
    ]);

    const now = new Date();
    const taskStats = {
      total: tasks.length,
      todo: tasks.filter((t) => t.status === 'todo').length,
      inProgress: tasks.filter((t) => t.status === 'in_progress').length,
      review: tasks.filter((t) => t.status === 'review').length,
      completed: tasks.filter((t) => t.status === 'completed').length,
      overdue: tasks.filter(
        (t) => t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < now
      ).length,
    };

    res.json({
      success: true,
      project: {
        ...project,
        taskStats,
        progress:
          taskStats.total === 0
            ? project.progress || 0
            : Math.round((taskStats.completed / taskStats.total) * 100),
      },
      tasks,
      activities,
      memberships,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new project
// @route   POST /api/projects
// @access  Private
const createProject = async (req, res, next) => {
  try {
    const {
      name,
      key,
      description,
      category,
      color,
      status,
      priority,
      startDate,
      deadline,
      manager,
      members = [],
      tags = [],
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Project name is required.' });
    }

    const generatedKey = (
      key?.trim() ||
      name
        .trim()
        .replace(/[^a-zA-Z0-9\s]/g, '')
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 4) ||
      'PRJ'
    ).toUpperCase();

    const managerId = manager || req.user._id;
    const memberSet = new Set([
      req.user._id.toString(),
      managerId.toString(),
      ...members.filter(Boolean).map((m) => m.toString()),
    ]);
    const uniqueMembers = [...memberSet];

    const project = await Project.create({
      name: name.trim(),
      key: generatedKey.slice(0, 8),
      description: description?.trim() || '',
      category: category?.trim() || 'Product',
      color: color || '#7c3aed',
      status: status || 'active',
      priority: priority || 'medium',
      startDate: startDate || new Date(),
      deadline: deadline || null,
      owner: req.user._id,
      manager: managerId,
      members: uniqueMembers,
      tags: Array.isArray(tags) ? tags.filter(Boolean).map((t) => t.trim()) : [],
    });

    // Create TeamMembership records
    await TeamMembership.insertMany(
      uniqueMembers.map((uid) => ({
        project: project._id,
        user: uid,
        role:
          uid === req.user._id.toString()
            ? 'owner'
            : uid === managerId.toString()
            ? 'manager'
            : 'member',
        status: 'active',
        invitedBy: req.user._id,
      }))
    );

    const io = req.app.get('io');
    const populated = await populateProject(Project.findById(project._id));

    await logActivity({
      io,
      project: project._id,
      actor: req.user._id,
      action: 'project_created',
      entityType: 'project',
      entityId: project._id,
      description: `${req.user.name} created project "${project.name}"`,
    });

    // Notify invited members
    for (const uid of uniqueMembers) {
      if (uid !== req.user._id.toString()) {
        await createNotification({
          io,
          recipient: uid,
          actor: req.user._id,
          type: 'project_invite',
          title: 'Added to New Project',
          message: `${req.user.name} added you to "${project.name}"`,
          link: `/projects/${project._id}`,
          project: project._id,
        });
      }
    }

    if (io) {
      io.emit('project:created', populated);
    }

    res.status(201).json({
      success: true,
      message: 'Project created successfully.',
      project: { ...populated.toObject(), taskStats: { total: 0, completed: 0, inProgress: 0, review: 0, todo: 0, overdue: 0 } },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a project
// @route   PUT /api/projects/:id
// @access  Private (owner, manager, admin)
const updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    if (!canManageProject(project, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Only the project owner, manager, or admin can edit this project.',
      });
    }

    const allowed = ['name', 'key', 'description', 'category', 'color', 'status', 'priority', 'startDate', 'deadline', 'manager', 'tags'];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        project[field] = req.body[field];
      }
    });

    // Ensure manager is always included in members
    if (project.manager && !project.members.map((m) => m.toString()).includes(project.manager.toString())) {
      project.members.push(project.manager);
      await TeamMembership.findOneAndUpdate(
        { project: project._id, user: project.manager },
        { role: 'manager', status: 'active', invitedBy: req.user._id },
        { upsert: true, new: true }
      );
    }

    await project.save();
    const populated = await populateProject(Project.findById(project._id));
    const io = req.app.get('io');

    await logActivity({
      io,
      project: project._id,
      actor: req.user._id,
      action: 'project_updated',
      entityType: 'project',
      entityId: project._id,
      description: `${req.user.name} updated project "${project.name}"`,
    });

    if (io) {
      io.to(`project:${project._id.toString()}`).emit('project:updated', populated);
      io.emit('project:updated', populated);
    }

    res.json({
      success: true,
      message: 'Project updated successfully.',
      project: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a project and all its related data
// @route   DELETE /api/projects/:id
// @access  Private (owner or admin)
const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const isOwner = project.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only the project owner or an admin can delete this project.',
      });
    }

    const taskIds = await Task.find({ project: project._id }).distinct('_id');
    await Promise.all([
      Comment.deleteMany({ $or: [{ project: project._id }, { task: { $in: taskIds } }] }),
      Task.deleteMany({ project: project._id }),
      TeamMembership.deleteMany({ project: project._id }),
      ActivityLog.deleteMany({ project: project._id }),
      Project.findByIdAndDelete(project._id),
    ]);

    const io = req.app.get('io');
    if (io) {
      io.emit('project:deleted', { projectId: project._id.toString() });
    }

    res.json({ success: true, message: 'Project and related tasks deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Add/invite a member to a project
// @route   POST /api/projects/:id/members
// @access  Private (owner, manager, admin)
const addProjectMember = async (req, res, next) => {
  try {
    const { userId, email, role = 'member' } = req.body;
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    if (!canManageProject(project, req.user)) {
      return res.status(403).json({ success: false, message: 'You do not have permission to add members.' });
    }

    const user = userId
      ? await User.findById(userId)
      : email
      ? await User.findOne({ email: email.toLowerCase().trim() })
      : null;

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found with the provided details.' });
    }

    const alreadyMember = project.members.some((m) => m.toString() === user._id.toString());
    if (!alreadyMember) {
      project.members.push(user._id);
    }
    if (role === 'manager') {
      project.manager = user._id;
    }
    await project.save();

    await TeamMembership.findOneAndUpdate(
      { project: project._id, user: user._id },
      {
        role: ['owner', 'manager', 'member', 'viewer'].includes(role) ? role : 'member',
        status: 'active',
        invitedBy: req.user._id,
        joinedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    const populated = await populateProject(Project.findById(project._id));
    const io = req.app.get('io');

    await logActivity({
      io,
      project: project._id,
      actor: req.user._id,
      action: 'member_added',
      entityType: 'member',
      entityId: user._id,
      description: `${req.user.name} added ${user.name} to "${project.name}"`,
    });

    await createNotification({
      io,
      recipient: user._id,
      actor: req.user._id,
      type: 'project_invite',
      title: 'Project Invitation',
      message: `${req.user.name} added you to "${project.name}" as ${role}.`,
      link: `/projects/${project._id}`,
      project: project._id,
    });

    if (io) {
      io.to(`project:${project._id.toString()}`).emit('project:updated', populated);
    }

    res.json({
      success: true,
      message: `${user.name} added to project.`,
      project: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove a member from a project
// @route   DELETE /api/projects/:id/members/:userId
// @access  Private (owner, manager, admin)
const removeProjectMember = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    if (!canManageProject(project, req.user)) {
      return res.status(403).json({ success: false, message: 'You do not have permission to remove members.' });
    }

    const targetId = req.params.userId;
    if (project.owner.toString() === targetId) {
      return res.status(400).json({ success: false, message: 'The project owner cannot be removed.' });
    }

    project.members = project.members.filter((m) => m.toString() !== targetId);
    if (project.manager.toString() === targetId) {
      project.manager = project.owner;
    }
    await project.save();

    await TeamMembership.findOneAndDelete({ project: project._id, user: targetId });
    await Task.updateMany({ project: project._id }, { $pull: { assignees: targetId } });

    const populated = await populateProject(Project.findById(project._id));
    const io = req.app.get('io');

    if (io) {
      io.to(`project:${project._id.toString()}`).emit('project:updated', populated);
    }

    res.json({
      success: true,
      message: 'Member removed from project.',
      project: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get project activity timeline
// @route   GET /api/projects/:id/activities
// @access  Private
const getProjectActivities = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    if (!canAccessProject(project, req.user)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const activities = await ActivityLog.find({ project: project._id })
      .populate('actor', 'name email avatar avatarColor jobTitle')
      .populate('task', 'title taskKey status')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ success: true, activities });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember,
  getProjectActivities,
};

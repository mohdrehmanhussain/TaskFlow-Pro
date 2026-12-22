const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const { escapeRegex } = require('../utils/validation');

// @desc    Global search across projects, tasks, and team members
// @route   GET /api/search?q=...
// @access  Private
const globalSearch = async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) {
      return res.json({ success: true, projects: [], tasks: [], users: [] });
    }

    const rx = new RegExp(escapeRegex(q), 'i');

    const projectFilter =
      req.user.role === 'admin'
        ? {}
        : {
            $or: [
              { owner: req.user._id },
              { manager: req.user._id },
              { members: req.user._id },
            ],
          };

    const accessibleProjects = await Project.find(projectFilter).distinct('_id');

    const [projects, tasks, users] = await Promise.all([
      Project.find({
        _id: { $in: accessibleProjects },
        $or: [{ name: rx }, { key: rx }, { description: rx }, { category: rx }],
      })
        .select('name key color status priority progress')
        .limit(6)
        .lean(),
      Task.find({
        project: { $in: accessibleProjects },
        $or: [{ title: rx }, { taskKey: rx }, { description: rx }, { tags: rx }],
      })
        .populate('project', 'name key color')
        .select('title taskKey status priority dueDate project')
        .limit(8)
        .lean(),
      User.find({
        isActive: true,
        $or: [{ name: rx }, { email: rx }, { jobTitle: rx }, { department: rx }],
      })
        .select('name email avatar avatarColor jobTitle role isOnline')
        .limit(6)
        .lean(),
    ]);

    res.json({ success: true, projects, tasks, users });
  } catch (error) {
    next(error);
  }
};

module.exports = { globalSearch };

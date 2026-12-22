const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const { escapeRegex } = require('../utils/validation');

// @desc    Get all active users (directory / autocomplete)
// @route   GET /api/users
// @access  Private
const getUsers = async (req, res, next) => {
  try {
    const { search, role } = req.query;
    const filter = { isActive: true };

    if (role && ['admin', 'manager', 'member'].includes(role)) {
      filter.role = role;
    }

    if (search && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { jobTitle: rx }, { department: rx }];
    }

    const users = await User.find(filter)
      .select('-settings.notifications')
      .sort({ isOnline: -1, name: 1 });

    res.json({ success: true, users });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single user profile with stats
// @route   GET /api/users/:id
// @access  Private
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-settings');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const [projectCount, assignedCount, completedCount, recentTasks] = await Promise.all([
      Project.countDocuments({
        $or: [{ owner: user._id }, { manager: user._id }, { members: user._id }],
      }),
      Task.countDocuments({ assignees: user._id }),
      Task.countDocuments({ assignees: user._id, status: 'completed' }),
      Task.find({ assignees: user._id })
        .populate('project', 'name key color')
        .sort({ updatedAt: -1 })
        .limit(6),
    ]);

    res.json({
      success: true,
      user,
      stats: {
        projects: projectCount,
        assignedTasks: assignedCount,
        completedTasks: completedCount,
        completionRate: assignedCount === 0 ? 0 : Math.round((completedCount / assignedCount) * 100),
      },
      recentTasks,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update current user's profile
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = ['name', 'jobTitle', 'department', 'bio', 'location', 'phone', 'avatarColor'];
    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
      }
    });

    if (updates.name !== undefined && updates.name.length < 2) {
      return res.status(400).json({ success: false, message: 'Name must be at least 2 characters.' });
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: user.toSafeJSON(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload profile avatar
// @route   POST /api/users/avatar
// @access  Private
const uploadUserAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select an image file to upload.' });
    }

    const user = await User.findById(req.user._id);

    // Clean up previous local avatar if it exists
    if (user.avatar && user.avatar.startsWith('/uploads/avatars/')) {
      const oldPath = path.join(__dirname, '..', user.avatar);
      if (fs.existsSync(oldPath)) {
        fs.unlink(oldPath, () => {});
      }
    }

    user.avatar = `/uploads/avatars/${req.file.filename}`;
    await user.save({ validateBeforeSave: false });

    const io = req.app.get('io');
    if (io) {
      io.emit('user:updated', { userId: user._id.toString(), avatar: user.avatar, name: user.name });
    }

    res.json({
      success: true,
      message: 'Profile picture updated.',
      avatar: user.avatar,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update current user's settings
// @route   PUT /api/users/settings
// @access  Private
const updateSettings = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const { theme, compactMode, defaultView, notifications } = req.body;

    if (theme && ['dark', 'light'].includes(theme)) {
      user.settings.theme = theme;
    }
    if (typeof compactMode === 'boolean') {
      user.settings.compactMode = compactMode;
    }
    if (defaultView && ['kanban', 'list', 'calendar'].includes(defaultView)) {
      user.settings.defaultView = defaultView;
    }
    if (notifications && typeof notifications === 'object') {
      const keys = ['email', 'push', 'taskAssigned', 'comments', 'deadlines', 'projectInvites'];
      keys.forEach((key) => {
        if (typeof notifications[key] === 'boolean') {
          user.settings.notifications[key] = notifications[key];
        }
      });
    }

    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      message: 'Settings saved successfully.',
      settings: user.settings,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a user's global role (admin only)
// @route   PUT /api/users/:id/role
// @access  Private (Admin)
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!['admin', 'manager', 'member'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role specified.' });
    }

    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.json({
      success: true,
      message: `Updated ${user.name}'s role to ${role}.`,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsers,
  getUserById,
  updateProfile,
  uploadUserAvatar,
  updateSettings,
  updateUserRole,
};

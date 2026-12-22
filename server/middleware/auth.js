const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Project = require('../models/Project');

const protect = async (req, res, next) => {
  try {
    let token = null;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in to continue.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account not found or has been deactivated.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Your session has expired. Please log in again.',
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Invalid authentication token.',
    });
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'You do not have permission to perform this action.',
    });
  }
  next();
};

const canAccessProject = (project, user) => {
  if (!project || !user) return false;
  if (user.role === 'admin') return true;
  const userId = user._id.toString();
  const ownerId = (project.owner?._id || project.owner)?.toString();
  const managerId = (project.manager?._id || project.manager)?.toString();
  const memberIds = (project.members || []).map((m) => (m._id || m).toString());
  return userId === ownerId || userId === managerId || memberIds.includes(userId);
};

const canManageProject = (project, user) => {
  if (!project || !user) return false;
  if (user.role === 'admin') return true;
  const userId = user._id.toString();
  const ownerId = (project.owner?._id || project.owner)?.toString();
  const managerId = (project.manager?._id || project.manager)?.toString();
  return userId === ownerId || userId === managerId;
};

const loadProjectAccess = async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.params.id;
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    if (!canAccessProject(project, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this project.',
      });
    }
    req.project = project;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  protect,
  authorize,
  canAccessProject,
  canManageProject,
  loadProjectAccess,
};

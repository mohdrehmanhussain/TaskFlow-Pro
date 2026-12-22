const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const TeamMembership = require('../models/TeamMembership');
const { isValidEmail, pickRandomColor } = require('../utils/validation');
const { createNotification } = require('../utils/notificationService');
const { logActivity } = require('../utils/activityLogger');
const crypto = require('crypto');

// @desc    Get full team directory with live workload stats
// @route   GET /api/team
// @access  Private
const getTeamDirectory = async (req, res, next) => {
  try {
    const users = await User.find({ isActive: true })
      .select('-settings')
      .sort({ isOnline: -1, role: 1, name: 1 })
      .lean();

    const [tasks, projects] = await Promise.all([
      Task.find({}).select('assignees status dueDate project').lean(),
      Project.find({}).select('members owner manager name key color').lean(),
    ]);

    const now = new Date();
    const enriched = users.map((u) => {
      const uid = u._id.toString();
      const userTasks = tasks.filter((t) =>
        (t.assignees || []).some((a) => a.toString() === uid)
      );
      const completed = userTasks.filter((t) => t.status === 'completed').length;
      const inProgress = userTasks.filter((t) => t.status === 'in_progress').length;
      const overdue = userTasks.filter(
        (t) => t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < now
      ).length;
      const userProjects = projects.filter(
        (p) =>
          p.owner.toString() === uid ||
          p.manager.toString() === uid ||
          (p.members || []).some((m) => m.toString() === uid)
      );

      return {
        ...u,
        stats: {
          projects: userProjects.length,
          totalTasks: userTasks.length,
          completedTasks: completed,
          inProgressTasks: inProgress,
          overdueTasks: overdue,
          completionRate: userTasks.length === 0 ? 0 : Math.round((completed / userTasks.length) * 100),
        },
        projectBadges: userProjects.slice(0, 4).map((p) => ({
          _id: p._id,
          name: p.name,
          key: p.key,
          color: p.color,
        })),
      };
    });

    res.json({ success: true, members: enriched });
  } catch (error) {
    next(error);
  }
};

// @desc    Invite a team member (creates account if email is new & adds to optional project)
// @route   POST /api/team/invite
// @access  Private (admin or manager or member inviting collaborator)
const inviteTeamMember = async (req, res, next) => {
  try {
    const { name, email, role = 'member', jobTitle, department, projectId } = req.body;

    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    let user = await User.findOne({ email: normalizedEmail });
    let isNewUser = false;
    let tempPassword = null;

    if (!user) {
      if (!name || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a name for the new team member.',
        });
      }
      isNewUser = true;
      tempPassword = `TF-${crypto.randomBytes(4).toString('hex')}`;
      user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password: tempPassword,
        role: ['admin', 'manager', 'member'].includes(role) && req.user.role === 'admin' ? role : 'member',
        jobTitle: jobTitle?.trim() || 'Collaborator',
        department: department?.trim() || 'Engineering',
        avatarColor: pickRandomColor(),
      });
    }

    const io = req.app.get('io');

    if (projectId) {
      const project = await Project.findById(projectId);
      if (project) {
        if (!project.members.some((m) => m.toString() === user._id.toString())) {
          project.members.push(user._id);
          await project.save();
        }
        await TeamMembership.findOneAndUpdate(
          { project: project._id, user: user._id },
          {
            role: role === 'manager' ? 'manager' : 'member',
            status: 'active',
            invitedBy: req.user._id,
          },
          { upsert: true, new: true }
        );

        await createNotification({
          io,
          recipient: user._id,
          actor: req.user._id,
          type: 'project_invite',
          title: 'Project Invitation',
          message: `${req.user.name} invited you to collaborate on "${project.name}".`,
          link: `/projects/${project._id}`,
          project: project._id,
        });

        await logActivity({
          io,
          project: project._id,
          actor: req.user._id,
          action: 'member_invited',
          entityType: 'member',
          entityId: user._id,
          description: `${req.user.name} invited ${user.name} to "${project.name}"`,
        });
      }
    }

    res.status(isNewUser ? 201 : 200).json({
      success: true,
      message: isNewUser
        ? `Invitation created for ${user.name}. Share the temporary password or ask them to reset.`
        : `${user.name} has been added to the team.`,
      member: user.toSafeJSON(),
      ...(isNewUser && tempPassword ? { tempPassword } : {}),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getTeamDirectory, inviteTeamMember };

const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');

// @desc    Get dashboard KPIs, analytics charts, deadlines, and recent activity
// @route   GET /api/dashboard
// @access  Private
const getDashboardData = async (req, res, next) => {
  try {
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

    const projects = await Project.find(projectFilter)
      .populate('manager', 'name avatar avatarColor')
      .populate('members', 'name avatar avatarColor isOnline')
      .sort({ updatedAt: -1 })
      .lean();

    const projectIds = projects.map((p) => p._id);
    const now = new Date();
    const in14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    const [tasks, teamMembersCount, onlineMembersCount, recentActivities] = await Promise.all([
      Task.find({ project: { $in: projectIds } })
        .populate('project', 'name key color')
        .populate('assignees', 'name avatar avatarColor')
        .lean(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: true, isOnline: true }),
      ActivityLog.find({
        $or: [{ project: { $in: projectIds } }, { project: null }],
      })
        .populate('actor', 'name email avatar avatarColor jobTitle')
        .populate('project', 'name key color')
        .populate('task', 'title taskKey')
        .sort({ createdAt: -1 })
        .limit(12)
        .lean(),
    ]);

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === 'completed').length;
    const inProgressTasks = tasks.filter((t) => t.status === 'in_progress').length;
    const reviewTasks = tasks.filter((t) => t.status === 'review').length;
    const todoTasks = tasks.filter((t) => t.status === 'todo').length;
    const pendingTasks = totalTasks - completedTasks;
    const overdueTasks = tasks.filter(
      (t) => t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < now
    ).length;

    const overallProgress =
      totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

    // Status distribution chart
    const statusDistribution = [
      { name: 'To Do', value: todoTasks, color: '#6366f1' },
      { name: 'In Progress', value: inProgressTasks, color: '#3b82f6' },
      { name: 'Under Review', value: reviewTasks, color: '#f59e0b' },
      { name: 'Completed', value: completedTasks, color: '#10b981' },
    ];

    // Priority breakdown chart
    const priorityDistribution = [
      { name: 'Low', count: tasks.filter((t) => t.priority === 'low').length, color: '#06b6d4' },
      { name: 'Medium', count: tasks.filter((t) => t.priority === 'medium').length, color: '#6366f1' },
      { name: 'High', count: tasks.filter((t) => t.priority === 'high').length, color: '#f59e0b' },
      { name: 'Critical', count: tasks.filter((t) => t.priority === 'critical').length, color: '#f43f5e' },
    ];

    // Productivity trend over the last 7 days
    const productivityTrend = [];
    for (let i = 6; i >= 0; i -= 1) {
      const dayStart = new Date(now);
      dayStart.setDate(now.getDate() - i);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const label = dayStart.toLocaleDateString('en-US', { weekday: 'short' });
      const created = tasks.filter(
        (t) => new Date(t.createdAt) >= dayStart && new Date(t.createdAt) <= dayEnd
      ).length;
      const completed = tasks.filter(
        (t) =>
          t.completedAt &&
          new Date(t.completedAt) >= dayStart &&
          new Date(t.completedAt) <= dayEnd
      ).length;

      productivityTrend.push({ day: label, created, completed });
    }

    // Per-project progress list
    const projectProgress = projects.map((p) => {
      const pTasks = tasks.filter((t) => (t.project?._id || t.project).toString() === p._id.toString());
      const pDone = pTasks.filter((t) => t.status === 'completed').length;
      return {
        _id: p._id,
        name: p.name,
        key: p.key,
        color: p.color,
        status: p.status,
        priority: p.priority,
        deadline: p.deadline,
        totalTasks: pTasks.length,
        completedTasks: pDone,
        progress: pTasks.length === 0 ? p.progress || 0 : Math.round((pDone / pTasks.length) * 100),
        members: p.members || [],
      };
    });

    // Upcoming deadlines (next 14 days, incomplete)
    const upcomingDeadlines = tasks
      .filter(
        (t) =>
          t.status !== 'completed' &&
          t.dueDate &&
          new Date(t.dueDate) >= now &&
          new Date(t.dueDate) <= in14Days
      )
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 8);

    // Overdue tasks list
    const overdueList = tasks
      .filter((t) => t.status !== 'completed' && t.dueDate && new Date(t.dueDate) < now)
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 5);

    res.json({
      success: true,
      stats: {
        totalProjects: projects.length,
        activeProjects: projects.filter((p) => p.status === 'active').length,
        totalTasks,
        completedTasks,
        pendingTasks,
        inProgressTasks,
        reviewTasks,
        overdueTasks,
        teamMembers: teamMembersCount,
        onlineMembers: onlineMembersCount,
        overallProgress,
      },
      charts: {
        statusDistribution,
        priorityDistribution,
        productivityTrend,
      },
      projectProgress,
      upcomingDeadlines,
      overdueList,
      recentActivities,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardData };

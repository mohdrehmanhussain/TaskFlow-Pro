require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Project = require('../models/Project');
const TeamMembership = require('../models/TeamMembership');
const Task = require('../models/Task');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');

const daysFromNow = (offsetDays) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d;
};

const runSeed = async () => {
  const shouldReset = process.argv.includes('--reset');

  await connectDB();

  if (shouldReset) {
    console.log('[Seed] Clearing existing collections...');
    await Promise.all([
      Comment.deleteMany({}),
      Notification.deleteMany({}),
      ActivityLog.deleteMany({}),
      Task.deleteMany({}),
      TeamMembership.deleteMany({}),
      Project.deleteMany({}),
      User.deleteMany({}),
    ]);
  } else {
    const existingUsers = await User.countDocuments();
    if (existingUsers > 0) {
      console.log('[Seed] Database already contains users. Run with --reset to wipe and re-seed.');
      await mongoose.disconnect();
      return;
    }
  }

  console.log('[Seed] Creating demo users...');
  const usersData = [
    {
      name: 'Aarav Mehta',
      email: 'admin@taskflow.pro',
      password: 'Password123!',
      role: 'admin',
      jobTitle: 'VP of Engineering',
      department: 'Engineering',
      bio: 'Leading distributed engineering teams to ship delightful SaaS products with speed and precision.',
      location: 'Bengaluru, IN',
      avatarColor: '#7c3aed',
      isOnline: true,
    },
    {
      name: 'Sophia Chen',
      email: 'sophia@taskflow.pro',
      password: 'Password123!',
      role: 'manager',
      jobTitle: 'Senior Product Manager',
      department: 'Product',
      bio: 'Bridging customer insights, roadmaps, and high-velocity execution across web and mobile platforms.',
      location: 'San Francisco, US',
      avatarColor: '#2563eb',
      isOnline: true,
    },
    {
      name: 'Liam O\'Connor',
      email: 'liam@taskflow.pro',
      password: 'Password123!',
      role: 'member',
      jobTitle: 'Lead UI/UX Designer',
      department: 'Design',
      bio: 'Obsessed with typography, motion choreography, glassmorphic surfaces, and accessible design systems.',
      location: 'Dublin, IE',
      avatarColor: '#06b6d4',
      isOnline: true,
    },
    {
      name: 'Priya Nair',
      email: 'priya@taskflow.pro',
      password: 'Password123!',
      role: 'member',
      jobTitle: 'Full-Stack Developer',
      department: 'Engineering',
      bio: 'Building resilient Node.js APIs, real-time Socket.io collaboration, and crisp React experiences.',
      location: 'Mumbai, IN',
      avatarColor: '#ec4899',
      isOnline: false,
    },
    {
      name: 'Marcus Rivera',
      email: 'marcus@taskflow.pro',
      password: 'Password123!',
      role: 'member',
      jobTitle: 'QA & DevOps Engineer',
      department: 'Infrastructure',
      bio: 'Automating CI/CD pipelines, monitoring uptime, and keeping every release rock-solid.',
      location: 'Austin, US',
      avatarColor: '#10b981',
      isOnline: false,
    },
  ];

  const users = [];
  for (const data of usersData) {
    users.push(await User.create(data));
  }
  const [admin, sophia, liam, priya, marcus] = users;

  console.log('[Seed] Creating demo projects...');
  const projectsData = [
    {
      name: 'TaskFlow Cloud 2.0',
      key: 'TFC',
      description:
        'Next-generation cloud workspace featuring real-time collaborative boards, AI sprint summaries, and enterprise SSO.',
      category: 'SaaS Platform',
      color: '#7c3aed',
      status: 'active',
      priority: 'critical',
      startDate: daysFromNow(-21),
      deadline: daysFromNow(18),
      owner: admin._id,
      manager: sophia._id,
      members: [admin._id, sophia._id, liam._id, priya._id, marcus._id],
      tags: ['React', 'Node.js', 'Socket.io', 'Flagship'],
      taskCounter: 8,
    },
    {
      name: 'Nova Mobile Redesign',
      key: 'NMR',
      description:
        'Complete visual and performance overhaul of the iOS & Android companion app with fluid gesture navigation.',
      category: 'Mobile App',
      color: '#06b6d4',
      status: 'active',
      priority: 'high',
      startDate: daysFromNow(-14),
      deadline: daysFromNow(25),
      owner: sophia._id,
      manager: liam._id,
      members: [sophia._id, liam._id, priya._id],
      tags: ['Design System', 'Mobile', 'UX'],
      taskCounter: 6,
    },
    {
      name: 'Analytics Engine V3',
      key: 'AEV',
      description:
        'High-throughput telemetry pipeline with interactive executive dashboards, anomaly detection, and scheduled exports.',
      category: 'Data & AI',
      color: '#3b82f6',
      status: 'active',
      priority: 'high',
      startDate: daysFromNow(-10),
      deadline: daysFromNow(12),
      owner: admin._id,
      manager: admin._id,
      members: [admin._id, priya._id, marcus._id],
      tags: ['MongoDB', 'Recharts', 'Performance'],
      taskCounter: 5,
    },
    {
      name: 'Q4 Launch Campaign',
      key: 'QLC',
      description:
        'Go-to-market product launch including interactive landing page, customer showcase videos, and press kit assets.',
      category: 'Marketing',
      color: '#ec4899',
      status: 'planning',
      priority: 'medium',
      startDate: daysFromNow(-5),
      deadline: daysFromNow(32),
      owner: sophia._id,
      manager: sophia._id,
      members: [admin._id, sophia._id, liam._id],
      tags: ['Launch', 'Brand', 'Growth'],
      taskCounter: 5,
    },
  ];

  const projects = await Project.insertMany(projectsData);
  const [tfc, nmr, aev, qlc] = projects;

  // Team memberships
  const memberships = [];
  for (const project of projects) {
    for (const memberId of project.members) {
      memberships.push({
        project: project._id,
        user: memberId,
        role:
          memberId.toString() === project.owner.toString()
            ? 'owner'
            : memberId.toString() === project.manager.toString()
            ? 'manager'
            : 'member',
        status: 'active',
        invitedBy: project.owner,
      });
    }
  }
  await TeamMembership.insertMany(memberships);

  console.log('[Seed] Creating demo tasks across Kanban columns...');
  const tasksInput = [
    // TFC (8 tasks)
    {
      project: tfc._id,
      taskKey: 'TFC-1',
      title: 'Architect Socket.io room synchronization layer',
      description: 'Design presence tracking, project/task rooms, and optimistic UI reconciliation when multiple teammates edit simultaneously.',
      status: 'completed',
      priority: 'critical',
      assignees: [priya._id, admin._id],
      reporter: admin._id,
      dueDate: daysFromNow(-4),
      completedAt: daysFromNow(-5),
      estimatedHours: 14,
      labels: [{ name: 'Backend', color: '#3b82f6' }, { name: 'Real-Time', color: '#06b6d4' }],
      tags: ['socket.io', 'architecture'],
      order: 0,
    },
    {
      project: tfc._id,
      taskKey: 'TFC-2',
      title: 'Design glassmorphic dark UI component library',
      description: 'Create reusable buttons, glowing stat cards, modals, badges, and responsive sidebar tokens.',
      status: 'completed',
      priority: 'high',
      assignees: [liam._id],
      reporter: sophia._id,
      dueDate: daysFromNow(-2),
      completedAt: daysFromNow(-3),
      estimatedHours: 18,
      labels: [{ name: 'Design', color: '#ec4899' }],
      tags: ['ui', 'tailwind'],
      order: 1,
    },
    {
      project: tfc._id,
      taskKey: 'TFC-3',
      title: 'Build drag-and-drop Kanban board interactions',
      description: 'Implement smooth column transfers with Framer Motion layout animations, live persistence, and mobile move menus.',
      status: 'in_progress',
      priority: 'critical',
      assignees: [priya._id, liam._id],
      reporter: sophia._id,
      dueDate: daysFromNow(3),
      estimatedHours: 16,
      labels: [{ name: 'Frontend', color: '#7c3aed' }, { name: 'Animation', color: '#8b5cf6' }],
      tags: ['kanban', 'framer-motion'],
      order: 0,
    },
    {
      project: tfc._id,
      taskKey: 'TFC-4',
      title: 'Implement JWT refresh & password reset security flow',
      description: 'Add bcrypt hashing, crypto SHA-256 reset tokens, expiration checks, and SMTP/dev fallback delivery.',
      status: 'review',
      priority: 'high',
      assignees: [marcus._id, priya._id],
      reporter: admin._id,
      dueDate: daysFromNow(2),
      estimatedHours: 10,
      labels: [{ name: 'Security', color: '#f43f5e' }, { name: 'Auth', color: '#f59e0b' }],
      tags: ['jwt', 'security'],
      order: 0,
    },
    {
      project: tfc._id,
      taskKey: 'TFC-5',
      title: 'Set up automated MongoDB backup & indexing strategy',
      description: 'Verify compound indexes for tasks, notifications, and activity logs. Document restore playbooks.',
      status: 'todo',
      priority: 'medium',
      assignees: [marcus._id],
      reporter: admin._id,
      dueDate: daysFromNow(9),
      estimatedHours: 8,
      labels: [{ name: 'DevOps', color: '#10b981' }],
      tags: ['mongodb', 'ops'],
      order: 0,
    },
    {
      project: tfc._id,
      taskKey: 'TFC-6',
      title: 'Optimize API rate limiting and Helmet headers',
      description: 'Tune express-rate-limit thresholds and verify cross-origin policies for avatar/attachment serving.',
      status: 'completed',
      priority: 'medium',
      assignees: [marcus._id],
      reporter: admin._id,
      dueDate: daysFromNow(-6),
      completedAt: daysFromNow(-6),
      estimatedHours: 4,
      labels: [{ name: 'Security', color: '#f43f5e' }],
      tags: ['express'],
      order: 2,
    },
    {
      project: tfc._id,
      taskKey: 'TFC-7',
      title: 'Add keyboard shortcut command palette (Ctrl+K)',
      description: 'Global search modal covering projects, tasks, and team members with instant keyboard navigation.',
      status: 'in_progress',
      priority: 'medium',
      assignees: [priya._id],
      reporter: sophia._id,
      dueDate: daysFromNow(5),
      estimatedHours: 7,
      labels: [{ name: 'UX', color: '#06b6d4' }],
      tags: ['search'],
      order: 1,
    },
    {
      project: tfc._id,
      taskKey: 'TFC-8',
      title: 'Write E2E smoke test checklist for internship demo',
      description: 'Verify login, task DnD, comment replies, notifications, avatar upload, and theme toggle.',
      status: 'todo',
      priority: 'low',
      assignees: [sophia._id, marcus._id],
      reporter: admin._id,
      dueDate: daysFromNow(-1), // intentionally overdue for dashboard showcase
      estimatedHours: 5,
      labels: [{ name: 'QA', color: '#f59e0b' }],
      tags: ['testing'],
      order: 1,
    },

    // NMR (6 tasks)
    {
      project: nmr._id,
      taskKey: 'NMR-1',
      title: 'Audit mobile navigation gesture conflicts',
      description: 'Collect usability findings on drawer swipe vs horizontal Kanban scroll across small viewports.',
      status: 'completed',
      priority: 'high',
      assignees: [liam._id],
      reporter: sophia._id,
      dueDate: daysFromNow(-5),
      completedAt: daysFromNow(-4),
      estimatedHours: 6,
      labels: [{ name: 'Research', color: '#06b6d4' }],
      tags: ['mobile', 'ux'],
      order: 0,
    },
    {
      project: nmr._id,
      taskKey: 'NMR-2',
      title: 'Create responsive card density tokens',
      description: 'Support comfortable and compact viewing modes synced to user preferences.',
      status: 'completed',
      priority: 'medium',
      assignees: [liam._id],
      reporter: sophia._id,
      dueDate: daysFromNow(-1),
      completedAt: daysFromNow(-1),
      estimatedHours: 5,
      labels: [{ name: 'Design', color: '#ec4899' }],
      tags: ['tokens'],
      order: 1,
    },
    {
      project: nmr._id,
      taskKey: 'NMR-3',
      title: 'Prototype dark/light theme transition polish',
      description: 'Ensure crisp contrast ratios and legible glass panels in both themes.',
      status: 'review',
      priority: 'high',
      assignees: [liam._id, priya._id],
      reporter: sophia._id,
      dueDate: daysFromNow(4),
      estimatedHours: 8,
      labels: [{ name: 'Theme', color: '#7c3aed' }],
      tags: ['css', 'accessibility'],
      order: 0,
    },
    {
      project: nmr._id,
      taskKey: 'NMR-4',
      title: 'Implement mobile quick-create task sheet',
      description: 'Streamlined form for creating tasks and assigning teammates on phones.',
      status: 'in_progress',
      priority: 'medium',
      assignees: [priya._id],
      reporter: sophia._id,
      dueDate: daysFromNow(7),
      estimatedHours: 9,
      labels: [{ name: 'Frontend', color: '#7c3aed' }],
      tags: ['responsive'],
      order: 0,
    },
    {
      project: nmr._id,
      taskKey: 'NMR-5',
      title: 'Optimize icon & illustration bundle size',
      description: 'Audit Lucide imports and keep Vite build chunks lean.',
      status: 'todo',
      priority: 'low',
      assignees: [priya._id],
      reporter: liam._id,
      dueDate: daysFromNow(15),
      estimatedHours: 4,
      labels: [{ name: 'Performance', color: '#10b981' }],
      tags: ['vite'],
      order: 0,
    },
    {
      project: nmr._id,
      taskKey: 'NMR-6',
      title: 'Conduct usability testing with 8 beta users',
      description: 'Record task completion times and gather feedback on board filtering.',
      status: 'todo',
      priority: 'high',
      assignees: [sophia._id],
      reporter: liam._id,
      dueDate: daysFromNow(11),
      estimatedHours: 12,
      labels: [{ name: 'Research', color: '#06b6d4' }],
      tags: ['feedback'],
      order: 1,
    },

    // AEV (5 tasks)
    {
      project: aev._id,
      taskKey: 'AEV-1',
      title: 'Aggregate 7-day productivity velocity metrics',
      description: 'Compute daily created vs completed task counts from MongoDB timestamps.',
      status: 'completed',
      priority: 'high',
      assignees: [admin._id, priya._id],
      reporter: admin._id,
      dueDate: daysFromNow(-3),
      completedAt: daysFromNow(-2),
      estimatedHours: 8,
      labels: [{ name: 'Analytics', color: '#3b82f6' }],
      tags: ['charts'],
      order: 0,
    },
    {
      project: aev._id,
      taskKey: 'AEV-2',
      title: 'Build Recharts status & priority visualization suite',
      description: 'Interactive area, bar, and donut charts with glowing tooltips and responsive containers.',
      status: 'in_progress',
      priority: 'high',
      assignees: [priya._id],
      reporter: admin._id,
      dueDate: daysFromNow(2),
      estimatedHours: 10,
      labels: [{ name: 'Frontend', color: '#7c3aed' }, { name: 'Data', color: '#3b82f6' }],
      tags: ['recharts'],
      order: 0,
    },
    {
      project: aev._id,
      taskKey: 'AEV-3',
      title: 'Add overdue task alert escalation logic',
      description: 'Highlight overdue deadlines across dashboard KPIs, Kanban cards, and calendar cells.',
      status: 'review',
      priority: 'critical',
      assignees: [marcus._id],
      reporter: admin._id,
      dueDate: daysFromNow(-2), // overdue
      estimatedHours: 6,
      labels: [{ name: 'Backend', color: '#3b82f6' }],
      tags: ['deadlines'],
      order: 0,
    },
    {
      project: aev._id,
      taskKey: 'AEV-4',
      title: 'Benchmark project progress aggregation pipeline',
      description: 'Profile query performance with 10k+ tasks using explain plans.',
      status: 'todo',
      priority: 'medium',
      assignees: [marcus._id, admin._id],
      reporter: admin._id,
      dueDate: daysFromNow(8),
      estimatedHours: 6,
      labels: [{ name: 'Database', color: '#10b981' }],
      tags: ['mongodb'],
      order: 0,
    },
    {
      project: aev._id,
      taskKey: 'AEV-5',
      title: 'Draft executive weekly report template',
      description: 'Outline KPIs, milestone progress, and team velocity insights.',
      status: 'todo',
      priority: 'low',
      assignees: [admin._id],
      reporter: sophia._id,
      dueDate: daysFromNow(14),
      estimatedHours: 4,
      labels: [{ name: 'Docs', color: '#f59e0b' }],
      tags: ['reporting'],
      order: 1,
    },

    // QLC (5 tasks)
    {
      project: qlc._id,
      taskKey: 'QLC-1',
      title: 'Craft hero section copy and interactive product preview',
      description: 'Showcase live Kanban columns, team presence badges, and analytics snapshots on the landing page.',
      status: 'completed',
      priority: 'high',
      assignees: [sophia._id, liam._id],
      reporter: sophia._id,
      dueDate: daysFromNow(-1),
      completedAt: daysFromNow(0),
      estimatedHours: 8,
      labels: [{ name: 'Marketing', color: '#ec4899' }],
      tags: ['landing'],
      order: 0,
    },
    {
      project: qlc._id,
      taskKey: 'QLC-2',
      title: 'Produce product walkthrough demo script',
      description: 'Highlight real-time collaboration across two browser windows for the internship presentation.',
      status: 'in_progress',
      priority: 'medium',
      assignees: [sophia._id],
      reporter: admin._id,
      dueDate: daysFromNow(6),
      estimatedHours: 5,
      labels: [{ name: 'Content', color: '#f59e0b' }],
      tags: ['demo'],
      order: 0,
    },
    {
      project: qlc._id,
      taskKey: 'QLC-3',
      title: 'Design social share Open Graph graphics',
      description: 'Create dark purple/cyan branded preview banners for LinkedIn and GitHub README.',
      status: 'todo',
      priority: 'low',
      assignees: [liam._id],
      reporter: sophia._id,
      dueDate: daysFromNow(16),
      estimatedHours: 4,
      labels: [{ name: 'Design', color: '#ec4899' }],
      tags: ['brand'],
      order: 0,
    },
    {
      project: qlc._id,
      taskKey: 'QLC-4',
      title: 'Prepare architecture & ER diagram slides',
      description: 'Visual summary of MERN stack, Mongoose schemas, JWT auth, and Socket.io events.',
      status: 'review',
      priority: 'medium',
      assignees: [admin._id, sophia._id],
      reporter: admin._id,
      dueDate: daysFromNow(4),
      estimatedHours: 6,
      labels: [{ name: 'Docs', color: '#f59e0b' }],
      tags: ['presentation'],
      order: 0,
    },
    {
      project: qlc._id,
      taskKey: 'QLC-5',
      title: 'Publish deployment guide for Render + Vercel + Atlas',
      description: 'Step-by-step cloud deployment checklist with environment variables.',
      status: 'todo',
      priority: 'medium',
      assignees: [marcus._id],
      reporter: admin._id,
      dueDate: daysFromNow(20),
      estimatedHours: 5,
      labels: [{ name: 'DevOps', color: '#10b981' }],
      tags: ['deployment'],
      order: 1,
    },
  ];

  const createdTasks = await Task.insertMany(tasksInput);

  // Recalculate project progress
  for (const project of projects) {
    const pTasks = createdTasks.filter((t) => t.project.toString() === project._id.toString());
    const done = pTasks.filter((t) => t.status === 'completed').length;
    project.progress = pTasks.length === 0 ? 0 : Math.round((done / pTasks.length) * 100);
    await project.save();
  }

  console.log('[Seed] Creating threaded comments and replies...');
  const tfc3 = createdTasks.find((t) => t.taskKey === 'TFC-3');
  const tfc4 = createdTasks.find((t) => t.taskKey === 'TFC-4');
  const aev2 = createdTasks.find((t) => t.taskKey === 'AEV-2');

  const c1 = await Comment.create({
    task: tfc3._id,
    project: tfc._id,
    author: sophia._id,
    content: 'The drag-and-drop animations feel super silky! Can we also add a quick move menu on mobile cards?',
  });
  await Comment.create({
    task: tfc3._id,
    project: tfc._id,
    author: priya._id,
    parentComment: c1._id,
    content: 'Already added! Tapping the card menu lets users move tasks to any column with one tap.',
  });
  await Comment.create({
    task: tfc3._id,
    project: tfc._id,
    author: liam._id,
    parentComment: c1._id,
    content: 'Love the glow border when dragging over a target column. Huge polish boost!',
  });

  await Comment.create({
    task: tfc4._id,
    project: tfc._id,
    author: marcus._id,
    content: 'Password reset tokens are SHA-256 hashed before saving in MongoDB and expire after 30 minutes.',
  });

  await Comment.create({
    task: aev2._id,
    project: aev._id,
    author: admin._id,
    content: 'Make sure the tooltip background uses our frosted glass dark surface so numbers pop cleanly.',
  });

  // Update comment counts
  await Task.findByIdAndUpdate(tfc3._id, { commentCount: 3 });
  await Task.findByIdAndUpdate(tfc4._id, { commentCount: 1 });
  await Task.findByIdAndUpdate(aev2._id, { commentCount: 1 });

  console.log('[Seed] Creating notifications...');
  await Notification.insertMany([
    {
      recipient: admin._id,
      actor: priya._id,
      type: 'task_completed',
      title: 'Task Completed',
      message: 'Priya Nair completed "Architect Socket.io room synchronization layer" (TFC-1)',
      link: `/projects/${tfc._id}`,
      project: tfc._id,
      read: false,
    },
    {
      recipient: admin._id,
      actor: sophia._id,
      type: 'comment_added',
      title: 'New Comment on Task',
      message: 'Sophia Chen commented on TFC-3: "The drag-and-drop animations feel super silky!"',
      link: `/projects/${tfc._id}?task=${tfc3._id}`,
      project: tfc._id,
      task: tfc3._id,
      read: false,
    },
    {
      recipient: admin._id,
      actor: marcus._id,
      type: 'deadline_reminder',
      title: 'Deadline Alert',
      message: 'Task "Add overdue task alert escalation logic" (AEV-3) is overdue and awaiting review.',
      link: `/projects/${aev._id}`,
      project: aev._id,
      read: false,
    },
    {
      recipient: admin._id,
      actor: liam._id,
      type: 'project_invite',
      title: 'Team Collaboration Active',
      message: 'Liam O\'Connor uploaded updated design tokens for Nova Mobile Redesign.',
      link: `/projects/${nmr._id}`,
      project: nmr._id,
      read: true,
      readAt: daysFromNow(-1),
    },
    {
      recipient: sophia._id,
      actor: priya._id,
      type: 'comment_reply',
      title: 'New Reply to Comment',
      message: 'Priya Nair replied to your comment on TFC-3.',
      link: `/projects/${tfc._id}?task=${tfc3._id}`,
      project: tfc._id,
      task: tfc3._id,
      read: false,
    },
  ]);

  console.log('[Seed] Creating activity history...');
  await ActivityLog.insertMany([
    {
      project: tfc._id,
      actor: admin._id,
      action: 'project_created',
      entityType: 'project',
      entityId: tfc._id,
      description: 'Aarav Mehta created project "TaskFlow Cloud 2.0"',
      createdAt: daysFromNow(-10),
    },
    {
      project: tfc._id,
      task: tfc3._id,
      actor: priya._id,
      action: 'task_moved',
      entityType: 'task',
      entityId: tfc3._id,
      description: 'Priya Nair moved TFC-3 from To Do to In Progress',
      createdAt: daysFromNow(-2),
    },
    {
      project: tfc._id,
      task: tfc3._id,
      actor: sophia._id,
      action: 'comment_added',
      entityType: 'comment',
      entityId: c1._id,
      description: 'Sophia Chen commented on TFC-3',
      createdAt: daysFromNow(-1),
    },
    {
      project: aev._id,
      actor: admin._id,
      action: 'task_completed',
      entityType: 'task',
      description: 'Aarav Mehta completed AEV-1: "Aggregate 7-day productivity velocity metrics"',
      createdAt: daysFromNow(-2),
    },
    {
      project: nmr._id,
      actor: liam._id,
      action: 'task_moved',
      entityType: 'task',
      description: 'Liam O\'Connor moved NMR-3 to Under Review',
      createdAt: daysFromNow(-1),
    },
    {
      project: qlc._id,
      actor: sophia._id,
      action: 'task_completed',
      entityType: 'task',
      description: 'Sophia Chen completed QLC-1: "Craft hero section copy and interactive product preview"',
      createdAt: new Date(),
    },
  ]);

  console.log('\n[Seed] ✅ TaskFlow Pro demo data created successfully!');
  console.log('--------------------------------------------------');
  console.log('Demo Accounts (all use password: Password123!)');
  console.log('  Admin   : admin@taskflow.pro');
  console.log('  Manager : sophia@taskflow.pro');
  console.log('  Design  : liam@taskflow.pro');
  console.log('  Dev     : priya@taskflow.pro');
  console.log('  QA/Ops  : marcus@taskflow.pro');
  console.log('--------------------------------------------------\n');

  await mongoose.disconnect();
};

runSeed().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});

import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Users,
  TrendingUp,
  ArrowRight,
  Calendar,
  Activity,
  Plus,
} from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Avatar, { AvatarGroup } from '../components/ui/Avatar';
import ProgressBar from '../components/ui/ProgressBar';
import { PriorityBadge } from '../components/ui/Badge';
import { DashboardSkeleton } from '../components/ui/Skeleton';
import ProjectModal from '../components/projects/ProjectModal';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatRelativeTime } from '../utils/formatters';

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-panel-strong rounded-xl border border-white/15 px-3 py-2 text-xs shadow-xl">
      {label && <p className="font-bold text-slate-900 dark:text-white mb-1">{label}</p>}
      {payload.map((entry, idx) => (
        <p key={idx} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: entry.color || entry.payload?.color }}
          />
          {entry.name}: <strong className="text-slate-900 dark:text-white">{entry.value}</strong>
        </p>
      ))}
    </div>
  );
};

export const DashboardPage = () => {
  const { user } = useAuth();
  const { socket, onlineUsers } = useSocket();
  const toast = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [projectModalOpen, setProjectModalOpen] = useState(false);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await api.get('/dashboard');
      if (res.data.success) {
        setData(res.data);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load dashboard analytics.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Real-time refresh hooks
  useEffect(() => {
    const onTaskCreated = () => fetchDashboard();
    window.addEventListener('taskflow:task-created', onTaskCreated);
    return () => window.removeEventListener('taskflow:task-created', onTaskCreated);
  }, [fetchDashboard]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => fetchDashboard();
    socket.on('dashboard:refresh', refresh);
    socket.on('task:created', refresh);
    socket.on('task:moved', refresh);
    socket.on('task:deleted', refresh);
    socket.on('project:created', refresh);
    socket.on('project:deleted', refresh);
    return () => {
      socket.off('dashboard:refresh', refresh);
      socket.off('task:created', refresh);
      socket.off('task:moved', refresh);
      socket.off('task:deleted', refresh);
      socket.off('project:created', refresh);
      socket.off('project:deleted', refresh);
    };
  }, [socket, fetchDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-12" />
        <DashboardSkeleton />
      </div>
    );
  }

  const stats = data?.stats || {};
  const charts = data?.charts || {
    statusDistribution: [],
    priorityDistribution: [],
    productivityTrend: [],
  };

  const kpis = [
    {
      label: 'Total Projects',
      value: stats.totalProjects || 0,
      sub: `${stats.activeProjects || 0} active now`,
      icon: FolderKanban,
      gradient: 'from-violet-600 to-indigo-600',
    },
    {
      label: 'Total Tasks',
      value: stats.totalTasks || 0,
      sub: `${stats.pendingTasks || 0} pending`,
      icon: Clock,
      gradient: 'from-blue-600 to-cyan-500',
    },
    {
      label: 'Completed Tasks',
      value: stats.completedTasks || 0,
      sub: `${stats.overallProgress || 0}% overall progress`,
      icon: CheckCircle2,
      gradient: 'from-emerald-500 to-teal-500',
    },
    {
      label: 'Overdue Tasks',
      value: stats.overdueTasks || 0,
      sub: `${Math.max(onlineUsers.length, stats.onlineMembers || 0)}/${stats.teamMembers || 0} members online`,
      icon: AlertTriangle,
      gradient: stats.overdueTasks > 0 ? 'from-rose-600 to-orange-500' : 'from-slate-600 to-slate-500',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
            Welcome back, <span className="gradient-text">{user?.name?.split(' ')[0]}</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Here's your live workspace overview, velocity metrics, and upcoming deadlines.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="secondary" leftIcon={Users} onClick={() => navigate('/team')}>
            Team ({stats.teamMembers || 0})
          </Button>
          <Button leftIcon={Plus} onClick={() => setProjectModalOpen(true)}>
            New Project
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Card hover glow className="p-5 relative overflow-hidden">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {kpi.label}
                    </p>
                    <p className="text-3xl font-display font-bold text-slate-900 dark:text-white mt-1.5">
                      {kpi.value}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{kpi.sub}</p>
                  </div>
                  <div
                    className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${kpi.gradient} flex items-center justify-center text-white shadow-lg shrink-0`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display font-bold text-base flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-cyan-400" /> Productivity Trend (7 Days)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tasks created vs completed across your projects
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
              {stats.overallProgress || 0}% Complete
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.productivityTrend}>
                <defs>
                  <linearGradient id="gradCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradDone" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#7c3aed"
                  strokeWidth={2.5}
                  fill="url(#gradCreated)"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#06b6d4"
                  strokeWidth={2.5}
                  fill="url(#gradDone)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 flex flex-col">
          <h2 className="font-display font-bold text-base mb-1">Task Status Breakdown</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            Distribution across Kanban stages
          </p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={4}
                  strokeWidth={0}
                >
                  {charts.statusDistribution.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {charts.statusDistribution.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs px-2">
                <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.name}
                </span>
                <strong className="text-slate-900 dark:text-white">{item.value}</strong>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Middle Row: Project Progress + Priority Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-base">Project Progress</h2>
            <Link
              to="/projects"
              className="text-xs font-semibold text-violet-400 hover:text-violet-300 flex items-center gap-1"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-4">
            {(data?.projectProgress || []).length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">
                No projects yet. Create your first project to track progress!
              </p>
            ) : (
              data.projectProgress.slice(0, 5).map((p) => (
                <div
                  key={p._id}
                  onClick={() => navigate(`/projects/${p._id}`)}
                  className="p-3.5 rounded-2xl bg-slate-200/35 dark:bg-white/[0.03] hover:bg-violet-500/[0.08] border border-slate-200/50 dark:border-white/5 cursor-pointer transition-all"
                >
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                        style={{ backgroundColor: p.color || '#7c3aed' }}
                      >
                        {p.key}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{p.name}</p>
                        <p className="text-[11px] text-slate-400">
                          {p.completedTasks}/{p.totalTasks} tasks completed
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <AvatarGroup users={p.members} max={3} size="xs" />
                      <span className="text-xs font-bold text-cyan-400 w-9 text-right">
                        {p.progress}%
                      </span>
                    </div>
                  </div>
                  <ProgressBar value={p.progress} color={p.color} height="h-1.5" />
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-5 flex flex-col">
          <h2 className="font-display font-bold text-base mb-1">Tasks by Priority</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Current workload intensity
          </p>
          <div className="h-60 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.priorityDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" name="Tasks" radius={[8, 8, 0, 0]}>
                  {charts.priorityDistribution.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bottom Row: Upcoming Deadlines + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <Calendar className="w-4 h-4 text-cyan-400" /> Upcoming Deadlines
            </h2>
            <Link to="/calendar" className="text-xs font-semibold text-violet-400 hover:underline">
              Open Calendar
            </Link>
          </div>
          <div className="space-y-2.5">
            {(data?.upcomingDeadlines || []).length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">
                No upcoming deadlines in the next 14 days.
              </p>
            ) : (
              data.upcomingDeadlines.map((t) => (
                <button
                  key={t._id}
                  onClick={() => navigate(`/projects/${t.project?._id || t.project}?task=${t._id}`)}
                  className="w-full text-left flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-200/35 dark:bg-white/[0.03] hover:bg-violet-500/10 border border-white/5 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-cyan-400">{t.taskKey}</p>
                    <p className="text-sm font-semibold truncate">{t.title}</p>
                    <p className="text-[11px] text-slate-400">{t.project?.name}</p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <PriorityBadge priority={t.priority} />
                    <p className="text-[11px] text-slate-400">{formatDate(t.dueDate)}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <Activity className="w-4 h-4 text-violet-400" /> Recent Activity
            </h2>
          </div>
          <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
            {(data?.recentActivities || []).length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">No recent activity logged.</p>
            ) : (
              data.recentActivities.map((act) => (
                <div key={act._id} className="flex items-start gap-3">
                  <Avatar user={act.actor} size="sm" />
                  <div className="min-w-0 flex-1 border-b border-slate-200/40 dark:border-white/5 pb-2.5">
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-snug">
                      {act.description}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400">
                      <span>{formatRelativeTime(act.createdAt)}</span>
                      {act.project?.key && (
                        <span
                          className="px-1.5 py-0.2 rounded text-[10px] font-semibold text-white"
                          style={{ backgroundColor: act.project.color || '#7c3aed' }}
                        >
                          {act.project.key}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <ProjectModal
        isOpen={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        onSaved={() => fetchDashboard()}
      />
    </div>
  );
};

export default DashboardPage;

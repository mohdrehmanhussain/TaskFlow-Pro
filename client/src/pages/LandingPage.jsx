import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  KanbanSquare,
  Zap,
  BarChart3,
  ShieldCheck,
  Users,
  Bell,
  CalendarDays,
  CheckCircle2,
  Sun,
  Moon,
} from 'lucide-react';
import Button from '../components/ui/Button';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: KanbanSquare,
    title: 'Interactive Kanban Boards',
    description:
      'Drag and drop tasks between To Do, In Progress, Under Review, and Completed with fluid Framer Motion transitions.',
    accent: 'from-violet-600 to-indigo-600',
  },
  {
    icon: Zap,
    title: 'Real-Time Socket.io Sync',
    description:
      'Every task update, comment reply, progress bar, and presence badge syncs instantly across teammates without refreshes.',
    accent: 'from-cyan-500 to-blue-600',
  },
  {
    icon: BarChart3,
    title: 'Executive Analytics',
    description:
      'Interactive Recharts visualizations track team velocity, priority breakdown, overdue risk, and project completion.',
    accent: 'from-blue-600 to-violet-600',
  },
  {
    icon: Users,
    title: 'Team Collaboration Hub',
    description:
      'Threaded task discussions, nested replies, typing indicators, live online status, and role-based permissions.',
    accent: 'from-pink-600 to-violet-600',
  },
  {
    icon: CalendarDays,
    title: 'Unified Calendar & List Views',
    description:
      'Switch seamlessly between Kanban boards, sortable tables, and monthly deadline calendars for every project.',
    accent: 'from-emerald-500 to-cyan-500',
  },
  {
    icon: ShieldCheck,
    title: 'Enterprise-Grade Security',
    description:
      'JWT authentication, bcrypt password hashing, SHA-256 reset tokens, Helmet headers, and rate-limited APIs.',
    accent: 'from-amber-500 to-rose-500',
  },
];

export const LandingPage = () => {
  const { isDark, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen app-ambient-bg grid-pattern text-slate-900 dark:text-slate-100 relative overflow-hidden">
      {/* Ambient glowing orbs */}
      <div className="pointer-events-none fixed top-[-10%] left-[10%] w-[460px] h-[460px] rounded-full bg-violet-600/20 blur-[130px]" />
      <div className="pointer-events-none fixed top-[25%] right-[5%] w-[420px] h-[420px] rounded-full bg-cyan-500/15 blur-[130px]" />

      {/* Top Navbar */}
      <header className="sticky top-0 z-40 glass-panel border-b border-slate-200/50 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 via-blue-500 to-cyan-400 flex items-center justify-center shadow-glow">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-lg tracking-tight">
              TaskFlow <span className="gradient-text">Pro</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-violet-400 transition-colors">
              Features
            </a>
            <a href="#preview" className="hover:text-violet-400 transition-colors">
              Preview
            </a>
            <a href="#workflow" className="hover:text-violet-400 transition-colors">
              Workflow
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-violet-600" />}
            </button>
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button size="sm" rightIcon={ArrowRight}>
                  Open Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login" className="hidden sm:block">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm" rightIcon={ArrowRight}>
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-20 lg:pt-24">
        <div className="text-center max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel border border-violet-500/30 text-xs font-semibold text-violet-400 mb-6"
          >
            <Bell className="w-3.5 h-3.5" />
            Real-time Collaboration · Powered by MERN + Socket.io
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.08]"
          >
            Ship Projects Faster with{' '}
            <span className="gradient-text">Intelligent Precision</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16 }}
            className="mt-6 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed"
          >
            TaskFlow Pro unites Kanban boards, sprint analytics, live team discussions, deadline
            calendars, and instant Socket.io synchronization inside one stunning glassmorphic
            command center.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.24 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3.5"
          >
            <Link to={isAuthenticated ? '/dashboard' : '/register'}>
              <Button size="lg" rightIcon={ArrowRight}>
                {isAuthenticated ? 'Launch Workspace' : 'Start Free Workspace'}
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="secondary" size="lg">
                Try Demo Account
              </Button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35 }}
            className="mt-7 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500 dark:text-slate-400"
          >
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Drag-and-Drop Kanban
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-cyan-400" /> Live Notifications & Presence
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-violet-400" /> MongoDB Persisted Data
            </span>
          </motion.div>
        </div>

        {/* Interactive Mock Preview */}
        <motion.div
          id="preview"
          initial={{ opacity: 0, y: 36 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="mt-14 glass-panel-strong rounded-3xl border border-white/15 p-4 sm:p-6 shadow-[0_25px_70px_-20px_rgba(124,58,237,0.35)] relative"
        >
          <div className="flex items-center justify-between mb-5 pb-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500/80" />
              <span className="w-3 h-3 rounded-full bg-amber-400/80" />
              <span className="w-3 h-3 rounded-full bg-emerald-400/80" />
              <span className="ml-3 text-xs font-mono text-slate-400">
                app.taskflow.pro / dashboard
              </span>
            </div>
            <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              3 teammates online
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
            {[
              { label: 'Active Projects', value: '4', color: 'text-violet-400' },
              { label: 'Total Tasks', value: '24', color: 'text-blue-400' },
              { label: 'Completed', value: '8', color: 'text-emerald-400' },
              { label: 'Sprint Velocity', value: '94%', color: 'text-cyan-400' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-slate-900/50 border border-white/10 p-4"
              >
                <p className="text-[11px] text-slate-400">{stat.label}</p>
                <p className={`text-2xl font-display font-bold mt-1 ${stat.color}`}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {[
              { col: 'To Do', dot: 'bg-indigo-400', cards: ['MongoDB backup playbook', 'OG banner assets'] },
              { col: 'In Progress', dot: 'bg-blue-400', cards: ['Drag-and-drop Kanban', 'Recharts suite'] },
              { col: 'Under Review', dot: 'bg-amber-400', cards: ['JWT reset security', 'Theme transitions'] },
              { col: 'Completed', dot: 'bg-emerald-400', cards: ['Socket.io room sync', 'Dark UI system'] },
            ].map((column) => (
              <div
                key={column.col}
                className="rounded-2xl bg-slate-900/40 border border-white/10 p-3 space-y-2.5"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                  <span className={`w-2 h-2 rounded-full ${column.dot}`} />
                  {column.col}
                </div>
                {column.cards.map((title) => (
                  <div
                    key={title}
                    className="rounded-xl bg-white/[0.04] border border-white/10 p-3 text-xs font-medium text-slate-200"
                  >
                    {title}
                    <div className="mt-2 h-1.5 w-16 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 opacity-75" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Features Grid */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400 mb-2">
            Built for High-Output Teams
          </p>
          <h2 className="font-display font-bold text-3xl sm:text-4xl">
            Everything you need to plan, build, and ship
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.06 }}
                className="glass-panel rounded-2xl p-6 glow-ring hover:-translate-y-1 transition-all duration-300"
              >
                <div
                  className={`w-11 h-11 rounded-xl bg-gradient-to-br ${feat.accent} flex items-center justify-center text-white shadow-lg mb-4`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-2">
                  {feat.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {feat.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-panel-strong rounded-3xl p-8 sm:p-12 border border-violet-500/25 text-center">
          <h2 className="font-display font-bold text-2xl sm:text-3xl mb-3">
            Ready to experience real-time project mastery?
          </h2>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-xl mx-auto mb-7">
            Launch your workspace in seconds or explore the seeded demo environment with 4 flagship
            projects, 24 tasks, threaded comments, and live notifications.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/register">
              <Button size="lg" rightIcon={ArrowRight}>
                Create Free Account
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="secondary" size="lg">
                Sign In to Demo
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="max-w-7xl mx-auto px-4 sm:px-6 py-8 border-t border-slate-200/50 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <p className="font-medium">
          © {new Date().getFullYear()} TaskFlow Pro · Advanced Full-Stack Project Management
        </p>
        <p>React · Tailwind · Framer Motion · Express · MongoDB · Socket.io</p>
      </footer>
    </div>
  );
};

export default LandingPage;

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Trash2,
  MessageSquare,
  CheckCircle2,
  FolderPlus,
  Clock,
  UserCheck,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';
import { useNotifications } from '../context/NotificationContext';
import { useToast } from '../context/ToastContext';
import { formatRelativeTime } from '../utils/formatters';

const ICON_MAP = {
  task_assigned: { icon: UserCheck, color: 'text-violet-400 bg-violet-500/15' },
  task_completed: { icon: CheckCircle2, color: 'text-emerald-400 bg-emerald-500/15' },
  comment_added: { icon: MessageSquare, color: 'text-cyan-400 bg-cyan-500/15' },
  comment_reply: { icon: MessageSquare, color: 'text-blue-400 bg-blue-500/15' },
  deadline_reminder: { icon: Clock, color: 'text-rose-400 bg-rose-500/15' },
  project_invite: { icon: FolderPlus, color: 'text-amber-400 bg-amber-500/15' },
  system: { icon: Bell, color: 'text-indigo-400 bg-indigo-500/15' },
};

export const NotificationsPage = () => {
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearRead,
  } = useNotifications();
  const toast = useToast();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');

  const filtered = notifications.filter((n) => {
    if (filter === 'unread') return !n.read;
    if (filter === 'read') return n.read;
    return true;
  });

  const handleOpen = async (n) => {
    if (!n.read) await markAsRead(n._id);
    if (n.link) navigate(n.link);
  };

  const handleMarkAll = async () => {
    await markAllAsRead();
    toast.success('All notifications marked as read.');
  };

  const handleClearRead = async () => {
    await clearRead();
    toast.success('Cleared read notifications.');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl flex items-center gap-2.5">
            <Bell className="w-7 h-7 text-violet-400" /> Notification Centre
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Stay synced with assignments, comment threads, invitations, and deadline alerts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button variant="secondary" size="sm" leftIcon={CheckCheck} onClick={handleMarkAll}>
              Mark all read
            </Button>
          )}
          {notifications.some((n) => n.read) && (
            <Button variant="ghost" size="sm" leftIcon={Trash2} onClick={handleClearRead}>
              Clear read
            </Button>
          )}
        </div>
      </div>

      {/* Filter pills */}
      <div className="inline-flex p-1 rounded-2xl glass-panel border border-white/10">
        {[
          { id: 'all', label: `All (${notifications.length})` },
          { id: 'unread', label: `Unread (${unreadCount})` },
          { id: 'read', label: `Read (${notifications.length - unreadCount})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              filter === tab.id
                ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-glow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'unread' ? 'All caught up!' : 'No notifications'}
          description="Real-time alerts will appear here whenever teammates assign tasks, comment, or finish milestones."
        />
      ) : (
        <Card className="divide-y divide-slate-200/40 dark:divide-white/10 overflow-hidden">
          {filtered.map((n) => {
            const style = ICON_MAP[n.type] || ICON_MAP.system;
            const Icon = style.icon;
            return (
              <div
                key={n._id}
                onClick={() => handleOpen(n)}
                className={`p-4 flex items-start gap-3.5 cursor-pointer hover:bg-violet-500/[0.06] transition-colors ${
                  !n.read ? 'bg-violet-500/[0.05]' : ''
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${style.color}`}>
                  <Icon className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{n.title}</p>
                    {!n.read && (
                      <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                    {n.message}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {formatRelativeTime(n.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  {!n.read && (
                    <button
                      onClick={() => markAsRead(n._id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10"
                      title="Mark as read"
                    >
                      <CheckCheck className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => deleteNotification(n._id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
};

export default NotificationsPage;

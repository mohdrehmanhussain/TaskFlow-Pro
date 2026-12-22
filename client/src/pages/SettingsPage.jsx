import { useEffect, useState } from 'react';
import { Sun, Moon, Bell, Layout, Save, ShieldCheck } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Select } from '../components/ui/Input';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

const ToggleSwitch = ({ checked, onChange, label, description }) => (
  <div className="flex items-center justify-between gap-4 py-3 border-b border-slate-200/40 dark:border-white/5 last:border-b-0">
    <div>
      <p className="text-sm font-semibold text-slate-900 dark:text-white">{label}</p>
      {description && <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>}
    </div>
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
        checked ? 'bg-gradient-to-r from-violet-600 to-cyan-500' : 'bg-slate-400/40 dark:bg-slate-700'
      }`}
      role="switch"
      aria-checked={checked}
    >
      <span
        className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'left-[22px]' : 'left-0.5'
        }`}
      />
    </button>
  </div>
);

export const SettingsPage = () => {
  const { user, updateUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    theme: theme || 'dark',
    compactMode: false,
    defaultView: 'kanban',
    notifications: {
      email: true,
      push: true,
      taskAssigned: true,
      comments: true,
      deadlines: true,
      projectInvites: true,
    },
  });

  useEffect(() => {
    if (user?.settings) {
      setSettings({
        theme: user.settings.theme || theme || 'dark',
        compactMode: Boolean(user.settings.compactMode),
        defaultView: user.settings.defaultView || 'kanban',
        notifications: {
          email: user.settings.notifications?.email ?? true,
          push: user.settings.notifications?.push ?? true,
          taskAssigned: user.settings.notifications?.taskAssigned ?? true,
          comments: user.settings.notifications?.comments ?? true,
          deadlines: user.settings.notifications?.deadlines ?? true,
          projectInvites: user.settings.notifications?.projectInvites ?? true,
        },
      });
    }
  }, [user, theme]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data } = await api.put('/users/settings', settings);
      setTheme(settings.theme);
      updateUser(data.user);
      toast.success('Settings saved!');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to save settings.'));
    } finally {
      setSaving(false);
    }
  };

  const updateNotif = (key, val) => {
    setSettings((prev) => ({
      ...prev,
      notifications: { ...prev.notifications, [key]: val },
    }));
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl">Workspace Settings</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Customize appearance, default views, and real-time notification alerts.
          </p>
        </div>
        <Button leftIcon={Save} loading={saving} onClick={handleSave}>
          Save Preferences
        </Button>
      </div>

      {/* Appearance */}
      <Card className="p-6 space-y-4">
        <h2 className="font-display font-bold text-base flex items-center gap-2">
          <Layout className="w-4 h-4 text-violet-400" /> Appearance & Layout
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            {
              id: 'dark',
              label: 'Dark Glass Theme',
              desc: 'Premium slate canvas with purple & cyan glow',
              icon: Moon,
            },
            {
              id: 'light',
              label: 'Light Frost Theme',
              desc: 'Clean daylight surface with subtle violet accents',
              icon: Sun,
            },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = settings.theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSettings((prev) => ({ ...prev, theme: opt.id }));
                  setTheme(opt.id);
                }}
                className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                  active
                    ? 'border-violet-500 bg-violet-500/15 shadow-glow'
                    : 'border-slate-200/60 dark:border-white/10 hover:border-violet-500/40'
                }`}
              >
                <div className="p-2 rounded-xl bg-white/10 text-cyan-400">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-semibold text-sm">{opt.label}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        <ToggleSwitch
          label="Compact Workspace Mode"
          description="Reduce outer padding for higher information density on wide screens."
          checked={settings.compactMode}
          onChange={(val) => setSettings((prev) => ({ ...prev, compactMode: val }))}
        />

        <div className="pt-2 max-w-xs">
          <Select
            label="Default Project View"
            value={settings.defaultView}
            onChange={(e) => setSettings((prev) => ({ ...prev, defaultView: e.target.value }))}
            options={[
              { value: 'kanban', label: 'Kanban Board' },
              { value: 'list', label: 'List / Table View' },
              { value: 'calendar', label: 'Calendar View' },
            ]}
          />
        </div>
      </Card>

      {/* Notification Preferences */}
      <Card className="p-6">
        <h2 className="font-display font-bold text-base flex items-center gap-2 mb-2">
          <Bell className="w-4 h-4 text-cyan-400" /> Notification Preferences
        </h2>
        <ToggleSwitch
          label="Real-Time Push Popups"
          description="Show live animated toast popups inside TaskFlow Pro."
          checked={settings.notifications.push}
          onChange={(v) => updateNotif('push', v)}
        />
        <ToggleSwitch
          label="Email Notifications"
          description="Send summaries for password resets, invitations, and reminders."
          checked={settings.notifications.email}
          onChange={(v) => updateNotif('email', v)}
        />
        <ToggleSwitch
          label="Task Assignments"
          description="Notify me immediately when a task is assigned to me."
          checked={settings.notifications.taskAssigned}
          onChange={(v) => updateNotif('taskAssigned', v)}
        />
        <ToggleSwitch
          label="Comments & Replies"
          description="Alert me on new discussions and threaded replies."
          checked={settings.notifications.comments}
          onChange={(v) => updateNotif('comments', v)}
        />
        <ToggleSwitch
          label="Deadline Reminders"
          description="Warn me when assigned tasks are approaching or past due."
          checked={settings.notifications.deadlines}
          onChange={(v) => updateNotif('deadlines', v)}
        />
        <ToggleSwitch
          label="Project Invitations"
          description="Notify me whenever I am added to a new project."
          checked={settings.notifications.projectInvites}
          onChange={(v) => updateNotif('projectInvites', v)}
        />
      </Card>

      {/* Account Summary */}
      <Card className="p-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold">Account Security Active</p>
            <p className="text-xs text-slate-400">
              JWT session protection · Role: <strong className="capitalize">{user?.role}</strong>
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default SettingsPage;

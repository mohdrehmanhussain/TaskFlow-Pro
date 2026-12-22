export const KANBAN_COLUMNS = [
  {
    id: 'todo',
    title: 'To Do',
    accent: '#6366f1',
    dotClass: 'bg-indigo-400',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  },
  {
    id: 'in_progress',
    title: 'In Progress',
    accent: '#3b82f6',
    dotClass: 'bg-blue-400',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  },
  {
    id: 'review',
    title: 'Under Review',
    accent: '#f59e0b',
    dotClass: 'bg-amber-400',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  {
    id: 'completed',
    title: 'Completed',
    accent: '#10b981',
    dotClass: 'bg-emerald-400',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
];

export const TASK_STATUS_MAP = KANBAN_COLUMNS.reduce((acc, col) => {
  acc[col.id] = col;
  return acc;
}, {});

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low', color: '#06b6d4', badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' },
  { value: 'medium', label: 'Medium', color: '#6366f1', badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30' },
  { value: 'high', label: 'High', color: '#f59e0b', badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  { value: 'critical', label: 'Critical', color: '#f43f5e', badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
];

export const PRIORITY_MAP = PRIORITY_OPTIONS.reduce((acc, item) => {
  acc[item.value] = item;
  return acc;
}, {});

export const PROJECT_STATUS_OPTIONS = [
  { value: 'planning', label: 'Planning', badgeClass: 'bg-slate-500/15 text-slate-300 border-slate-500/30' },
  { value: 'active', label: 'Active', badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  { value: 'on_hold', label: 'On Hold', badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  { value: 'completed', label: 'Completed', badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
  { value: 'archived', label: 'Archived', badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
];

export const PROJECT_COLORS = [
  '#7c3aed',
  '#6366f1',
  '#3b82f6',
  '#06b6d4',
  '#10b981',
  '#ec4899',
  '#f59e0b',
  '#f43f5e',
];

export const LABEL_PRESETS = [
  { name: 'Frontend', color: '#7c3aed' },
  { name: 'Backend', color: '#3b82f6' },
  { name: 'Design', color: '#ec4899' },
  { name: 'Real-Time', color: '#06b6d4' },
  { name: 'Security', color: '#f43f5e' },
  { name: 'Bug', color: '#f97316' },
  { name: 'QA', color: '#f59e0b' },
  { name: 'DevOps', color: '#10b981' },
  { name: 'Docs', color: '#6366f1' },
];

export const ROLE_BADGE_MAP = {
  admin: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  manager: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  member: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
};

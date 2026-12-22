import { PRIORITY_MAP, TASK_STATUS_MAP, PROJECT_STATUS_OPTIONS, ROLE_BADGE_MAP } from '../../utils/constants';

export const Badge = ({ children, className = '', style }) => (
  <span
    style={style}
    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${className}`}
  >
    {children}
  </span>
);

export const PriorityBadge = ({ priority }) => {
  const item = PRIORITY_MAP[priority] || PRIORITY_MAP.medium;
  return (
    <Badge className={item.badgeClass}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: item.color }} />
      {item.label}
    </Badge>
  );
};

export const StatusBadge = ({ status }) => {
  const item = TASK_STATUS_MAP[status] || TASK_STATUS_MAP.todo;
  return (
    <Badge className={item.badgeClass}>
      <span className={`w-1.5 h-1.5 rounded-full ${item.dotClass}`} />
      {item.title}
    </Badge>
  );
};

export const ProjectStatusBadge = ({ status }) => {
  const item =
    PROJECT_STATUS_OPTIONS.find((s) => s.value === status) || PROJECT_STATUS_OPTIONS[1];
  return <Badge className={item.badgeClass}>{item.label}</Badge>;
};

export const RoleBadge = ({ role }) => (
  <Badge className={ROLE_BADGE_MAP[role] || ROLE_BADGE_MAP.member}>
    {String(role || 'member').charAt(0).toUpperCase() + String(role || 'member').slice(1)}
  </Badge>
);

import { getInitials, resolveAssetUrl } from '../../utils/formatters';

const SIZE_MAP = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-9 h-9 text-xs',
  lg: 'w-12 h-12 text-sm',
  xl: 'w-20 h-20 text-xl',
};

const DOT_MAP = {
  xs: 'w-1.5 h-1.5',
  sm: 'w-2.5 h-2.5',
  md: 'w-2.5 h-2.5',
  lg: 'w-3 h-3',
  xl: 'w-4 h-4',
};

export const Avatar = ({ user, size = 'md', showStatus = false, isOnline, className = '' }) => {
  const src = resolveAssetUrl(user?.avatar);
  const initials = getInitials(user?.name || 'User');
  const online = isOnline !== undefined ? isOnline : user?.isOnline;

  return (
    <div className={`relative inline-flex shrink-0 ${className}`} title={user?.name}>
      {src ? (
        <img
          src={src}
          alt={user?.name || 'User'}
          className={`${SIZE_MAP[size] || SIZE_MAP.md} rounded-full object-cover ring-2 ring-white/20 dark:ring-slate-900`}
        />
      ) : (
        <div
          style={{ backgroundColor: user?.avatarColor || '#7c3aed' }}
          className={`${SIZE_MAP[size] || SIZE_MAP.md} rounded-full flex items-center justify-center font-bold text-white ring-2 ring-white/20 dark:ring-slate-900 select-none`}
        >
          {initials}
        </div>
      )}
      {showStatus && (
        <span
          className={`absolute bottom-0 right-0 rounded-full ring-2 ring-white dark:ring-slate-950 ${DOT_MAP[size] || DOT_MAP.md} ${online ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-slate-500'}`}
        />
      )}
    </div>
  );
};

export const AvatarGroup = ({ users = [], max = 4, size = 'xs' }) => {
  const visible = users.slice(0, max);
  const extra = users.length - visible.length;

  return (
    <div className="flex items-center -space-x-2">
      {visible.map((u, idx) => (
        <Avatar key={u._id || idx} user={u} size={size} className="hover:z-10 transition-transform hover:scale-110" />
      ))}
      {extra > 0 && (
        <span
          className={`${SIZE_MAP[size] || SIZE_MAP.xs} rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center font-semibold ring-2 ring-white dark:ring-slate-900`}
        >
          +{extra}
        </span>
      )}
    </div>
  );
};

export default Avatar;

import { Inbox } from 'lucide-react';
import Button from './Button';

export const EmptyState = ({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  description = 'Get started by creating your first item.',
  actionLabel,
  onAction,
  className = '',
}) => (
  <div
    className={`glass-panel rounded-2xl p-10 text-center flex flex-col items-center justify-center gap-3 ${className}`}
  >
    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-600/20 to-cyan-500/20 border border-violet-500/25 flex items-center justify-center text-violet-400">
      <Icon className="w-7 h-7" />
    </div>
    <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">{title}</h3>
    <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">{description}</p>
    {actionLabel && onAction && (
      <Button onClick={onAction} className="mt-2">
        {actionLabel}
      </Button>
    )}
  </div>
);

export default EmptyState;

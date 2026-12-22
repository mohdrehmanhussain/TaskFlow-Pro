import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  MessageSquare,
  Paperclip,
  MoreHorizontal,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { PriorityBadge } from '../ui/Badge';
import { AvatarGroup } from '../ui/Avatar';
import { KANBAN_COLUMNS } from '../../utils/constants';
import { formatDate, isOverdue } from '../../utils/formatters';

export const TaskCard = ({
  task,
  onClick,
  onMove,
  onDragStart,
  isDragging = false,
  showProject = false,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const overdue = isOverdue(task.dueDate, task.status);
  const isCompleted = task.status === 'completed';

  return (
    <motion.div
      layout
      layoutId={`task-${task._id}`}
      draggable
      onDragStart={(e) => onDragStart?.(e, task)}
      onClick={() => onClick?.(task)}
      whileHover={{ y: -2 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      className={`group relative rounded-2xl p-3.5 cursor-pointer select-none border transition-all duration-200 ${
        isDragging
          ? 'opacity-40 scale-95 border-violet-500'
          : 'glass-panel border-slate-200/60 dark:border-white/10 hover:border-violet-500/45 hover:shadow-[0_12px_28px_-12px_rgba(124,58,237,0.35)]'
      }`}
    >
      {/* Top row: key + priority + quick move menu */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          {isCompleted && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
          <span className="text-[11px] font-mono font-semibold text-cyan-500 dark:text-cyan-400">
            {task.taskKey || 'TASK'}
          </span>
          {showProject && task.project?.key && (
            <span
              className="text-[10px] font-semibold px-1.5 py-0.5 rounded text-white"
              style={{ backgroundColor: task.project.color || '#7c3aed' }}
            >
              {task.project.key}
            </span>
          )}
        </div>

        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
            title="Move task"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92 }}
                onMouseLeave={() => setMenuOpen(false)}
                className="absolute right-0 mt-1 w-40 glass-panel-strong rounded-xl border border-white/15 shadow-2xl p-1 z-30"
              >
                <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Move to
                </p>
                {KANBAN_COLUMNS.filter((c) => c.id !== task.status).map((col) => (
                  <button
                    key={col.id}
                    onClick={() => {
                      setMenuOpen(false);
                      onMove?.(task, col.id);
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-violet-500/15 transition-colors"
                  >
                    <ArrowRight className="w-3 h-3 text-violet-400" />
                    {col.title}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Title */}
      <h4
        className={`text-sm font-semibold leading-snug mb-2.5 ${
          isCompleted
            ? 'line-through text-slate-400 dark:text-slate-500'
            : 'text-slate-900 dark:text-white'
        }`}
      >
        {task.title}
      </h4>

      {/* Labels */}
      {task.labels?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {task.labels.slice(0, 3).map((label, idx) => (
            <span
              key={`${label.name}-${idx}`}
              className="px-2 py-0.5 rounded-md text-[10px] font-semibold"
              style={{
                backgroundColor: `${label.color || '#7c3aed'}22`,
                color: label.color || '#a78bfa',
                border: `1px solid ${label.color || '#7c3aed'}44`,
              }}
            >
              {label.name}
            </span>
          ))}
        </div>
      )}

      {/* Meta footer */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/50 dark:border-white/5">
        <div className="flex items-center gap-2 flex-wrap">
          <PriorityBadge priority={task.priority} />
          {task.dueDate && (
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                overdue ? 'text-rose-400 font-semibold' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {overdue ? <AlertCircle className="w-3 h-3" /> : <Calendar className="w-3 h-3" />}
              {formatDate(task.dueDate)}
            </span>
          )}
        </div>

        <AvatarGroup users={task.assignees || []} max={3} size="xs" />
      </div>

      {(task.commentCount > 0 || task.attachments?.length > 0) && (
        <div className="flex items-center gap-3 mt-2 pt-1.5 text-[11px] text-slate-400">
          {task.commentCount > 0 && (
            <span className="flex items-center gap-1">
              <MessageSquare className="w-3 h-3" /> {task.commentCount}
            </span>
          )}
          {task.attachments?.length > 0 && (
            <span className="flex items-center gap-1">
              <Paperclip className="w-3 h-3" /> {task.attachments.length}
            </span>
          )}
        </div>
      )}
    </motion.div>
  );
};

export default TaskCard;

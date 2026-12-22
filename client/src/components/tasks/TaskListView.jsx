import { Calendar, MessageSquare, Paperclip, AlertCircle } from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../ui/Badge';
import { AvatarGroup } from '../ui/Avatar';
import { formatDate, isOverdue } from '../../utils/formatters';

export const TaskListView = ({ tasks = [], onSelectTask, showProject = true }) => {
  if (tasks.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
        No tasks match the current filters.
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl overflow-hidden border border-slate-200/60 dark:border-white/10">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200/60 dark:border-white/10 bg-slate-200/35 dark:bg-white/[0.03] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="py-3 px-4">Key</th>
              <th className="py-3 px-4">Task</th>
              {showProject && <th className="py-3 px-4">Project</th>}
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Priority</th>
              <th className="py-3 px-4">Assignees</th>
              <th className="py-3 px-4">Due Date</th>
              <th className="py-3 px-4 text-right">Meta</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/40 dark:divide-white/5 text-sm">
            {tasks.map((task) => {
              const overdue = isOverdue(task.dueDate, task.status);
              return (
                <tr
                  key={task._id}
                  onClick={() => onSelectTask?.(task)}
                  className="hover:bg-violet-500/[0.07] cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-cyan-500 dark:text-cyan-400 whitespace-nowrap">
                    {task.taskKey || '—'}
                  </td>
                  <td className="py-3 px-4 max-w-xs">
                    <p
                      className={`font-semibold truncate ${
                        task.status === 'completed'
                          ? 'line-through text-slate-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.labels?.length > 0 && (
                      <div className="flex gap-1 mt-1">
                        {task.labels.slice(0, 2).map((l, i) => (
                          <span
                            key={i}
                            className="text-[10px] px-1.5 py-0.2 rounded font-medium"
                            style={{ backgroundColor: `${l.color}22`, color: l.color }}
                          >
                            {l.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  {showProject && (
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: task.project?.color || '#7c3aed' }}
                        />
                        {task.project?.name || '—'}
                      </span>
                    </td>
                  )}
                  <td className="py-3 px-4 whitespace-nowrap">
                    <StatusBadge status={task.status} />
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <PriorityBadge priority={task.priority} />
                  </td>
                  <td className="py-3 px-4">
                    <AvatarGroup users={task.assignees || []} max={3} size="xs" />
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 text-xs ${
                        overdue ? 'text-rose-400 font-semibold' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {overdue ? <AlertCircle className="w-3.5 h-3.5" /> : <Calendar className="w-3.5 h-3.5" />}
                      {formatDate(task.dueDate)}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap text-xs text-slate-400">
                    <div className="inline-flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" /> {task.commentCount || 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Paperclip className="w-3.5 h-3.5" /> {task.attachments?.length || 0}
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TaskListView;

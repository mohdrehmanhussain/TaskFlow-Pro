import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { KANBAN_COLUMNS } from '../../utils/constants';
import TaskCard from './TaskCard';

export const KanbanBoard = ({
  tasks = [],
  onMoveTask,
  onSelectTask,
  onAddTask,
  showProject = false,
}) => {
  const [draggedTask, setDraggedTask] = useState(null);
  const [overColumn, setOverColumn] = useState(null);

  const handleDragStart = (e, task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', task._id);
  };

  const handleDragOver = (e, colId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (overColumn !== colId) setOverColumn(colId);
  };

  const handleDrop = (e, colId) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    const target = draggedTask || tasks.find((t) => t._id === taskId);
    setDraggedTask(null);
    setOverColumn(null);

    if (target && target.status !== colId) {
      onMoveTask?.(target, colId);
    }
  };

  const handleDragEnd = () => {
    setDraggedTask(null);
    setOverColumn(null);
  };

  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start"
      onDragEnd={handleDragEnd}
    >
      {KANBAN_COLUMNS.map((column) => {
        const colTasks = tasks.filter((t) => t.status === column.id);
        const isOver = overColumn === column.id;

        return (
          <div
            key={column.id}
            onDragOver={(e) => handleDragOver(e, column.id)}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) {
                setOverColumn(null);
              }
            }}
            onDrop={(e) => handleDrop(e, column.id)}
            className={`rounded-2xl p-3.5 min-h-[340px] flex flex-col gap-3 transition-all duration-200 border ${
              isOver
                ? 'bg-violet-600/12 border-violet-500/60 shadow-[0_0_24px_-6px_rgba(124,58,237,0.5)]'
                : 'glass-panel border-slate-200/60 dark:border-white/10'
            }`}
          >
            {/* Column header */}
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${column.dotClass}`}
                  style={{ boxShadow: `0 0 10px ${column.accent}` }}
                />
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  {column.title}
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                  {colTasks.length}
                </span>
              </div>

              {onAddTask && (
                <button
                  onClick={() => onAddTask(column.id)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-violet-500/20 transition-colors"
                  title={`Add task to ${column.title}`}
                >
                  <Plus className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Cards list */}
            <div className="flex-1 flex flex-col gap-2.5">
              {colTasks.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={`flex-1 min-h-[110px] rounded-xl border-2 border-dashed flex items-center justify-center text-xs transition-colors ${
                    isOver
                      ? 'border-violet-400 text-violet-300 bg-violet-500/10'
                      : 'border-slate-300/40 dark:border-white/10 text-slate-400'
                  }`}
                >
                  {isOver ? 'Drop task here' : 'No tasks yet'}
                </motion.div>
              ) : (
                colTasks.map((task) => (
                  <TaskCard
                    key={task._id}
                    task={task}
                    showProject={showProject}
                    isDragging={draggedTask?._id === task._id}
                    onDragStart={handleDragStart}
                    onClick={onSelectTask}
                    onMove={onMoveTask}
                  />
                ))
              )}
            </div>

            {onAddTask && (
              <button
                onClick={() => onAddTask(column.id)}
                className="w-full py-2 rounded-xl text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-violet-400 hover:bg-violet-500/10 border border-dashed border-slate-300/50 dark:border-white/10 flex items-center justify-center gap-1.5 transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> Add Task
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default KanbanBoard;

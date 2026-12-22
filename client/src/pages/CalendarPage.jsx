import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, CalendarDays } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import TaskModal from '../components/tasks/TaskModal';
import CreateTaskModal from '../components/tasks/CreateTaskModal';
import api, { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { PRIORITY_MAP } from '../utils/constants';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const CalendarPage = () => {
  const toast = useToast();
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [defaultDueDate, setDefaultDueDate] = useState('');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tasks', {
        params: { year, month: month + 1 },
      });
      if (data.success) setTasks(data.tasks || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load calendar tasks.'));
    } finally {
      setLoading(false);
    }
  }, [year, month, toast]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDay; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push(new Date(year, month, day));
    }
    return cells;
  }, [year, month]);

  const tasksByDate = useMemo(() => {
    const map = new Map();
    tasks.forEach((task) => {
      if (!task.dueDate) return;
      const d = new Date(task.dueDate);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(task);
    });
    return map;
  }, [tasks]);

  const today = new Date();
  const isToday = (date) =>
    date &&
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();

  const monthLabel = currentDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl flex items-center gap-2.5">
            <CalendarDays className="w-7 h-7 text-cyan-400" /> Schedule Calendar
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Visualize task deadlines across the month. Click any day to schedule a new task.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCurrentDate(new Date())}
          >
            Today
          </Button>
          <div className="flex items-center glass-panel rounded-xl border border-white/10 p-1">
            <button
              onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
              className="p-1.5 rounded-lg hover:bg-white/10"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-sm font-display font-bold min-w-[140px] text-center">
              {monthLabel}
            </span>
            <button
              onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
              className="p-1.5 rounded-lg hover:bg-white/10"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <Button
            size="sm"
            leftIcon={Plus}
            onClick={() => {
              setDefaultDueDate('');
              setCreateOpen(true);
            }}
          >
            Schedule
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="grid grid-cols-7 border-b border-slate-200/60 dark:border-white/10 bg-slate-200/30 dark:bg-white/[0.03]">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-3 text-center text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {calendarDays.map((date, idx) => {
            if (!date) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="min-h-[110px] sm:min-h-[130px] border-r border-b border-slate-200/40 dark:border-white/5 bg-slate-200/20 dark:bg-slate-950/25"
                />
              );
            }

            const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
            const dayTasks = tasksByDate.get(key) || [];
            const activeToday = isToday(date);

            return (
              <div
                key={key}
                onClick={() => {
                  setDefaultDueDate(date.toISOString().split('T')[0]);
                  setCreateOpen(true);
                }}
                className={`min-h-[110px] sm:min-h-[130px] p-2 border-r border-b border-slate-200/40 dark:border-white/5 cursor-pointer hover:bg-violet-500/[0.06] transition-colors flex flex-col gap-1 ${
                  activeToday ? 'bg-violet-500/[0.08]' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                      activeToday
                        ? 'bg-gradient-to-br from-violet-600 to-cyan-500 text-white shadow-glow'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {date.getDate()}
                  </span>
                  {dayTasks.length > 0 && (
                    <span className="text-[10px] text-slate-400 font-semibold">
                      {dayTasks.length}
                    </span>
                  )}
                </div>

                <div className="space-y-1 overflow-hidden">
                  {dayTasks.slice(0, 3).map((t) => {
                    const pColor = PRIORITY_MAP[t.priority]?.color || '#6366f1';
                    return (
                      <button
                        key={t._id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTask(t);
                        }}
                        className="w-full text-left px-1.5 py-1 rounded-md text-[10px] font-semibold truncate border transition-transform hover:scale-[1.02]"
                        style={{
                          backgroundColor: `${pColor}22`,
                          borderColor: `${pColor}45`,
                          color: t.status === 'completed' ? '#64748b' : undefined,
                          textDecoration: t.status === 'completed' ? 'line-through' : 'none',
                        }}
                      >
                        {t.taskKey} {t.title}
                      </button>
                    );
                  })}
                  {dayTasks.length > 3 && (
                    <p className="text-[10px] text-cyan-400 font-semibold pl-1">
                      +{dayTasks.length - 3} more
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {loading && (
          <div className="py-3 text-center text-xs text-slate-400">Syncing calendar events...</div>
        )}
      </Card>

      <CreateTaskModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        defaultDueDate={defaultDueDate}
        onCreated={() => fetchTasks()}
      />

      <TaskModal
        task={selectedTask}
        isOpen={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        onUpdated={() => fetchTasks()}
        onDeleted={() => fetchTasks()}
      />
    </div>
  );
};

export default CalendarPage;

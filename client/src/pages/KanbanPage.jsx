import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, KanbanSquare, List, RefreshCw } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { Input, Select } from '../components/ui/Input';
import { BoardSkeleton } from '../components/ui/Skeleton';
import KanbanBoard from '../components/tasks/KanbanBoard';
import TaskListView from '../components/tasks/TaskListView';
import TaskModal from '../components/tasks/TaskModal';
import CreateTaskModal from '../components/tasks/CreateTaskModal';
import api, { getErrorMessage } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { PRIORITY_OPTIONS } from '../utils/constants';

export const KanbanPage = () => {
  const { socket } = useSocket();
  const toast = useToast();

  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('kanban');

  const [projectFilter, setProjectFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('order');
  const [search, setSearch] = useState('');

  const [selectedTask, setSelectedTask] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createStatus, setCreateStatus] = useState('todo');

  const fetchTasks = useCallback(async () => {
    try {
      const { data } = await api.get('/tasks', {
        params: {
          projectId: projectFilter,
          priority: priorityFilter,
          assignee: assigneeFilter,
          sort: sortBy,
          search: search.trim() || undefined,
        },
      });
      if (data.success) setTasks(data.tasks || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load tasks.'));
    } finally {
      setLoading(false);
    }
  }, [projectFilter, priorityFilter, assigneeFilter, sortBy, search, toast]);

  useEffect(() => {
    api
      .get('/projects')
      .then(({ data }) => setProjects(data.projects || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(fetchTasks, 160);
    return () => clearTimeout(t);
  }, [fetchTasks]);

  useEffect(() => {
    const onGlobalTask = () => fetchTasks();
    window.addEventListener('taskflow:task-created', onGlobalTask);
    return () => window.removeEventListener('taskflow:task-created', onGlobalTask);
  }, [fetchTasks]);

  // Real-time Socket.io sync across users
  useEffect(() => {
    if (!socket) return undefined;
    const onCreated = (task) => {
      setTasks((prev) => (prev.some((t) => t._id === task._id) ? prev : [...prev, task]));
    };
    const onUpdated = (task) => {
      setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
    };
    const onDeleted = ({ taskId }) => {
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
    };

    socket.on('task:created', onCreated);
    socket.on('task:updated', onUpdated);
    socket.on('task:moved', onUpdated);
    socket.on('task:deleted', onDeleted);
    return () => {
      socket.off('task:created', onCreated);
      socket.off('task:updated', onUpdated);
      socket.off('task:moved', onUpdated);
      socket.off('task:deleted', onDeleted);
    };
  }, [socket]);

  const handleMoveTask = async (task, newStatus) => {
    const prevTasks = [...tasks];
    setTasks((prev) => prev.map((t) => (t._id === task._id ? { ...t, status: newStatus } : t)));
    try {
      const { data } = await api.patch(`/tasks/${task._id}/move`, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t._id === task._id ? data.task : t)));
      toast.success(data.message);
    } catch (error) {
      setTasks(prevTasks);
      toast.error(getErrorMessage(error, 'Could not move task.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl">Kanban Task Board</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Drag and drop cards across columns — changes synchronize in real time for your team.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="icon" onClick={fetchTasks} title="Refresh board">
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Button
            leftIcon={Plus}
            onClick={() => {
              setCreateStatus('todo');
              setCreateOpen(true);
            }}
          >
            New Task
          </Button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <Card className="p-4 flex flex-col xl:flex-row xl:items-center gap-3">
        <Input
          icon={Search}
          placeholder="Search tasks by title, key, or tag..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          containerClass="flex-1"
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            containerClass="w-44"
          >
            <option value="all" className="bg-slate-900">
              All Projects
            </option>
            {projects.map((p) => (
              <option key={p._id} value={p._id} className="bg-slate-900">
                {p.name} ({p.key})
              </option>
            ))}
          </Select>

          <Select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            containerClass="w-36"
          >
            <option value="all" className="bg-slate-900">
              All Priority
            </option>
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p.value} value={p.value} className="bg-slate-900">
                {p.label}
              </option>
            ))}
          </Select>

          <Select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            containerClass="w-36"
          >
            <option value="all" className="bg-slate-900">
              All Members
            </option>
            <option value="me" className="bg-slate-900">
              Assigned to Me
            </option>
          </Select>

          <Select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            containerClass="w-36"
          >
            <option value="order" className="bg-slate-900">
              Board Order
            </option>
            <option value="priority" className="bg-slate-900">
              Priority
            </option>
            <option value="dueDate" className="bg-slate-900">
              Deadline
            </option>
            <option value="createdAt" className="bg-slate-900">
              Newest First
            </option>
          </Select>

          <div className="flex items-center p-1 rounded-xl bg-slate-200/50 dark:bg-slate-900/60 border border-white/10">
            <button
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'kanban' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
              title="Kanban view"
            >
              <KanbanSquare className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'list' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
              title="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </Card>

      {loading ? (
        <BoardSkeleton />
      ) : viewMode === 'kanban' ? (
        <KanbanBoard
          tasks={tasks}
          showProject
          onMoveTask={handleMoveTask}
          onSelectTask={(t) => setSelectedTask(t)}
          onAddTask={(colId) => {
            setCreateStatus(colId);
            setCreateOpen(true);
          }}
        />
      ) : (
        <TaskListView tasks={tasks} showProject onSelectTask={(t) => setSelectedTask(t)} />
      )}

      <CreateTaskModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        defaultProjectId={projectFilter !== 'all' ? projectFilter : ''}
        defaultStatus={createStatus}
        onCreated={(task) => {
          setTasks((prev) => (prev.some((t) => t._id === task._id) ? prev : [...prev, task]));
        }}
      />

      <TaskModal
        task={selectedTask}
        isOpen={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        onUpdated={(updated) => {
          setTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
        }}
        onDeleted={(taskId) => {
          setTasks((prev) => prev.filter((t) => t._id !== taskId));
        }}
      />
    </div>
  );
};

export default KanbanPage;

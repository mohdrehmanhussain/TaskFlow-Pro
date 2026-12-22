import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  KanbanSquare,
  List,
  Users,
  Activity,
  Plus,
  Edit3,
  Trash2,
  UserPlus,
  Calendar,
  Search,
  X,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Avatar from '../components/ui/Avatar';
import ProgressBar from '../components/ui/ProgressBar';
import { Input, Select } from '../components/ui/Input';
import { PriorityBadge, ProjectStatusBadge, RoleBadge } from '../components/ui/Badge';
import { BoardSkeleton } from '../components/ui/Skeleton';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import KanbanBoard from '../components/tasks/KanbanBoard';
import TaskListView from '../components/tasks/TaskListView';
import TaskModal from '../components/tasks/TaskModal';
import CreateTaskModal from '../components/tasks/CreateTaskModal';
import ProjectModal from '../components/projects/ProjectModal';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatRelativeTime } from '../utils/formatters';
import { PRIORITY_OPTIONS } from '../utils/constants';

export const ProjectDetailsPage = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { socket, joinProject, leaveProject, isUserOnline } = useSocket();
  const toast = useToast();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [activities, setActivities] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('kanban');

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('order');

  const [selectedTask, setSelectedTask] = useState(null);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createTaskStatus, setCreateTaskStatus] = useState('todo');
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newMemberId, setNewMemberId] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('member');

  const fetchDetails = useCallback(async () => {
    try {
      const [pRes, uRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get('/users'),
      ]);
      if (pRes.data.success) {
        setProject(pRes.data.project);
        setTasks(pRes.data.tasks || []);
        setActivities(pRes.data.activities || []);
      }
      setAllUsers(uRes.data.users || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load project details.'));
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, toast]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  // Open task modal when linked via ?task=...
  useEffect(() => {
    const taskId = searchParams.get('task');
    if (taskId && tasks.length > 0) {
      const found = tasks.find((t) => t._id === taskId);
      if (found) setSelectedTask(found);
    }
  }, [searchParams, tasks]);

  // Real-time Socket.io sync for this project
  useEffect(() => {
    if (!socket || !id) return undefined;
    joinProject(id);

    const onTaskCreated = (task) => {
      if (String(task.project?._id || task.project) !== String(id)) return;
      setTasks((prev) => (prev.some((t) => t._id === task._id) ? prev : [...prev, task]));
    };
    const onTaskUpdated = (task) => {
      if (String(task.project?._id || task.project) !== String(id)) return;
      setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
    };
    const onTaskDeleted = ({ taskId, projectId }) => {
      if (String(projectId) !== String(id)) return;
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
    };
    const onProgress = ({ projectId, progress, totalTasks, completedTasks }) => {
      if (String(projectId) !== String(id)) return;
      setProject((prev) =>
        prev
          ? {
              ...prev,
              progress,
              taskStats: { ...(prev.taskStats || {}), total: totalTasks, completed: completedTasks },
            }
          : prev
      );
    };
    const onActivity = (act) => {
      setActivities((prev) => [act, ...prev].slice(0, 50));
    };

    socket.on('task:created', onTaskCreated);
    socket.on('task:updated', onTaskUpdated);
    socket.on('task:moved', onTaskUpdated);
    socket.on('task:deleted', onTaskDeleted);
    socket.on('project:progress', onProgress);
    socket.on('project:activity', onActivity);

    return () => {
      leaveProject(id);
      socket.off('task:created', onTaskCreated);
      socket.off('task:updated', onTaskUpdated);
      socket.off('task:moved', onTaskUpdated);
      socket.off('task:deleted', onTaskDeleted);
      socket.off('project:progress', onProgress);
      socket.off('project:activity', onActivity);
    };
  }, [socket, id, joinProject, leaveProject]);

  const filteredTasks = useMemo(() => {
    let list = [...tasks];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.taskKey || '').toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q)
      );
    }
    if (priorityFilter !== 'all') {
      list = list.filter((t) => t.priority === priorityFilter);
    }
    if (sortBy === 'priority') {
      const weight = { critical: 0, high: 1, medium: 2, low: 3 };
      list.sort((a, b) => (weight[a.priority] ?? 4) - (weight[b.priority] ?? 4));
    } else if (sortBy === 'dueDate') {
      list.sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      });
    }
    return list;
  }, [tasks, search, priorityFilter, sortBy]);

  const handleMoveTask = async (task, newStatus) => {
    const prevTasks = [...tasks];
    setTasks((prev) => prev.map((t) => (t._id === task._id ? { ...t, status: newStatus } : t)));
    try {
      const { data } = await api.patch(`/tasks/${task._id}/move`, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t._id === task._id ? data.task : t)));
      toast.success(data.message);
    } catch (error) {
      setTasks(prevTasks);
      toast.error(getErrorMessage(error, 'Failed to move task.'));
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newMemberId) return;
    try {
      const { data } = await api.post(`/projects/${id}/members`, {
        userId: newMemberId,
        role: newMemberRole,
      });
      setProject((prev) => ({ ...prev, ...data.project }));
      setNewMemberId('');
      toast.success(data.message);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to add member.'));
    }
  };

  const handleRemoveMember = async (memberId) => {
    try {
      const { data } = await api.delete(`/projects/${id}/members/${memberId}`);
      setProject((prev) => ({ ...prev, ...data.project }));
      toast.success(data.message);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to remove member.'));
    }
  };

  const handleDeleteProject = async () => {
    setDeleting(true);
    try {
      await api.delete(`/projects/${id}`);
      toast.success('Project deleted.');
      navigate('/projects');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete project.'));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 glass-panel rounded-2xl skeleton-shimmer" />
        <BoardSkeleton />
      </div>
    );
  }

  if (!project) return null;

  const canManage =
    isAdmin ||
    String(project.owner?._id || project.owner) === String(user?._id) ||
    String(project.manager?._id || project.manager) === String(user?._id);

  const memberIds = new Set((project.members || []).map((m) => String(m._id || m)));
  const availableUsers = allUsers.filter((u) => !memberIds.has(String(u._id)));

  const stats = project.taskStats || {
    total: tasks.length,
    completed: tasks.filter((t) => t.status === 'completed').length,
    inProgress: tasks.filter((t) => t.status === 'in_progress').length,
    review: tasks.filter((t) => t.status === 'review').length,
    todo: tasks.filter((t) => t.status === 'todo').length,
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="p-5 sm:p-6 relative overflow-hidden">
        <div
          className="absolute top-0 left-0 right-0 h-1.5"
          style={{ background: `linear-gradient(90deg, ${project.color || '#7c3aed'}, #06b6d4)` }}
        />

        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            <button
              onClick={() => navigate('/projects')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-violet-400 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Projects
            </button>

            <div className="flex items-center gap-3 flex-wrap">
              <span
                className="w-11 h-11 rounded-xl flex items-center justify-center font-display font-bold text-sm text-white shadow-lg shrink-0"
                style={{ backgroundColor: project.color || '#7c3aed' }}
              >
                {project.key}
              </span>
              <div className="min-w-0">
                <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
                  {project.name}
                </h1>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <ProjectStatusBadge status={project.status} />
                  <PriorityBadge priority={project.priority} />
                  {project.deadline && (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                      <Calendar className="w-3.5 h-3.5 text-cyan-400" /> Due{' '}
                      {formatDate(project.deadline, { includeYear: true })}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {project.description && (
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
                {project.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canManage && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={Edit3}
                  onClick={() => setEditProjectOpen(true)}
                >
                  Edit
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  leftIcon={Trash2}
                  onClick={() => setConfirmDeleteOpen(true)}
                >
                  Delete
                </Button>
              </>
            )}
            <Button
              size="sm"
              leftIcon={Plus}
              onClick={() => {
                setCreateTaskStatus('todo');
                setCreateTaskOpen(true);
              }}
            >
              Add Task
            </Button>
          </div>
        </div>

        {/* Progress & Quick Metrics */}
        <div className="mt-5 pt-4 border-t border-slate-200/50 dark:border-white/10 grid grid-cols-1 lg:grid-cols-5 gap-4 items-center">
          <div className="lg:col-span-2">
            <ProgressBar value={project.progress || 0} color={project.color} showLabel />
          </div>
          <div className="lg:col-span-3 flex flex-wrap items-center gap-5 text-xs">
            <div>
              <span className="text-slate-400 block">Total Tasks</span>
              <strong className="text-base font-display">{stats.total}</strong>
            </div>
            <div>
              <span className="text-slate-400 block">In Progress</span>
              <strong className="text-base font-display text-blue-400">{stats.inProgress}</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Under Review</span>
              <strong className="text-base font-display text-amber-400">{stats.review}</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Completed</span>
              <strong className="text-base font-display text-emerald-400">{stats.completed}</strong>
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <Avatar user={project.manager} size="sm" />
              <div>
                <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                  Manager
                </span>
                <span className="font-semibold text-xs">{project.manager?.name}</span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-2xl glass-panel border border-white/10">
          {[
            { id: 'kanban', label: 'Kanban', icon: KanbanSquare },
            { id: 'list', label: 'List View', icon: List },
            { id: 'team', label: `Team (${project.members?.length || 0})`, icon: Users },
            { id: 'activity', label: 'Activity', icon: Activity },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-glow'
                    : 'text-slate-500 dark:text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {(activeTab === 'kanban' || activeTab === 'list') && (
          <div className="flex flex-wrap items-center gap-2">
            <Input
              icon={Search}
              placeholder="Filter tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              containerClass="w-48 sm:w-56"
              className="py-2 text-xs"
            />
            <Select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              containerClass="w-32"
              className="py-2 text-xs"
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
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              containerClass="w-36"
              className="py-2 text-xs"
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
            </Select>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'kanban' && (
        <KanbanBoard
          tasks={filteredTasks}
          onMoveTask={handleMoveTask}
          onSelectTask={(t) => setSelectedTask(t)}
          onAddTask={(colId) => {
            setCreateTaskStatus(colId);
            setCreateTaskOpen(true);
          }}
        />
      )}

      {activeTab === 'list' && (
        <TaskListView
          tasks={filteredTasks}
          showProject={false}
          onSelectTask={(t) => setSelectedTask(t)}
        />
      )}

      {activeTab === 'team' && (
        <div className="space-y-5">
          {canManage && availableUsers.length > 0 && (
            <Card className="p-4">
              <form
                onSubmit={handleAddMember}
                className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
              >
                <Select
                  label="Add Collaborator to Project"
                  value={newMemberId}
                  onChange={(e) => setNewMemberId(e.target.value)}
                  containerClass="flex-1"
                >
                  <option value="" className="bg-slate-900">
                    Choose a team member...
                  </option>
                  {availableUsers.map((u) => (
                    <option key={u._id} value={u._id} className="bg-slate-900">
                      {u.name} ({u.email})
                    </option>
                  ))}
                </Select>
                <Select
                  label="Project Role"
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value)}
                  containerClass="sm:w-36"
                >
                  <option value="member" className="bg-slate-900">
                    Member
                  </option>
                  <option value="manager" className="bg-slate-900">
                    Manager
                  </option>
                  <option value="viewer" className="bg-slate-900">
                    Viewer
                  </option>
                </Select>
                <Button type="submit" leftIcon={UserPlus} disabled={!newMemberId}>
                  Add Member
                </Button>
              </form>
            </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(project.members || []).map((member) => {
              const isOwner = String(project.owner?._id || project.owner) === String(member._id);
              const isMgr = String(project.manager?._id || project.manager) === String(member._id);
              return (
                <Card key={member._id} className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      user={member}
                      size="md"
                      showStatus
                      isOnline={isUserOnline(member._id) || member.isOnline}
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{member.name}</p>
                      <p className="text-xs text-slate-400 truncate">{member.jobTitle}</p>
                      <div className="mt-1">
                        <RoleBadge role={isOwner ? 'admin' : isMgr ? 'manager' : 'member'} />
                      </div>
                    </div>
                  </div>
                  {canManage && !isOwner && (
                    <button
                      onClick={() => handleRemoveMember(member._id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                      title="Remove from project"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'activity' && (
        <Card className="p-5">
          <h3 className="font-display font-bold text-base mb-4">Project Activity Timeline</h3>
          {activities.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">No activity recorded yet.</p>
          ) : (
            <div className="space-y-4 border-l border-violet-500/25 pl-4 ml-2">
              {activities.map((act) => (
                <div key={act._id} className="relative flex items-start gap-3">
                  <span className="absolute -left-[22px] top-1.5 w-2.5 h-2.5 rounded-full bg-violet-500 shadow-glow" />
                  <Avatar user={act.actor} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm text-slate-800 dark:text-slate-200">{act.description}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {formatRelativeTime(act.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <CreateTaskModal
        isOpen={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
        defaultProjectId={project._id}
        defaultStatus={createTaskStatus}
        onCreated={(task) => {
          setTasks((prev) => (prev.some((t) => t._id === task._id) ? prev : [...prev, task]));
        }}
      />

      <TaskModal
        task={selectedTask}
        isOpen={Boolean(selectedTask)}
        onClose={() => {
          setSelectedTask(null);
          if (searchParams.has('task')) {
            searchParams.delete('task');
            setSearchParams(searchParams, { replace: true });
          }
        }}
        onUpdated={(updated) => {
          setTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
        }}
        onDeleted={(taskId) => {
          setTasks((prev) => prev.filter((t) => t._id !== taskId));
        }}
      />

      <ProjectModal
        isOpen={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        project={project}
        onSaved={() => fetchDetails()}
      />

      <ConfirmDialog
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteProject}
        loading={deleting}
        title="Delete Project"
        message={`Permanently delete "${project.name}" and all related tasks, comments, and logs?`}
      />
    </div>
  );
};

export default ProjectDetailsPage;

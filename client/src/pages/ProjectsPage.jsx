import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, LayoutGrid, List, FolderKanban, Edit3, Trash2 } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { Input, Select } from '../components/ui/Input';
import EmptyState from '../components/ui/EmptyState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import ProgressBar from '../components/ui/ProgressBar';
import { PriorityBadge, ProjectStatusBadge } from '../components/ui/Badge';
import { AvatarGroup } from '../components/ui/Avatar';
import { Skeleton } from '../components/ui/Skeleton';
import ProjectCard from '../components/projects/ProjectCard';
import ProjectModal from '../components/projects/ProjectModal';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { PRIORITY_OPTIONS, PROJECT_STATUS_OPTIONS } from '../utils/constants';
import { formatDate } from '../utils/formatters';

export const ProjectsPage = () => {
  const { user, isAdmin } = useAuth();
  const { socket } = useSocket();
  const toast = useToast();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('grid');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [deletingProject, setDeletingProject] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchProjects = useCallback(async () => {
    try {
      const { data } = await api.get('/projects', {
        params: {
          search: search.trim() || undefined,
          status: statusFilter,
          priority: priorityFilter,
        },
      });
      if (data.success) setProjects(data.projects || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load projects.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, toast]);

  useEffect(() => {
    const t = setTimeout(fetchProjects, 180);
    return () => clearTimeout(t);
  }, [fetchProjects]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => fetchProjects();
    socket.on('project:created', refresh);
    socket.on('project:updated', refresh);
    socket.on('project:deleted', refresh);
    socket.on('project:progress', refresh);
    return () => {
      socket.off('project:created', refresh);
      socket.off('project:updated', refresh);
      socket.off('project:deleted', refresh);
      socket.off('project:progress', refresh);
    };
  }, [socket, fetchProjects]);

  const canManage = (project) => {
    if (isAdmin) return true;
    const uid = user?._id;
    return (
      String(project.owner?._id || project.owner) === String(uid) ||
      String(project.manager?._id || project.manager) === String(uid)
    );
  };

  const handleConfirmDelete = async () => {
    if (!deletingProject) return;
    setDeleting(true);
    try {
      await api.delete(`/projects/${deletingProject._id}`);
      toast.success(`Deleted "${deletingProject.name}".`);
      setDeletingProject(null);
      fetchProjects();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete project.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl">Projects</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage workspaces, assign managers, track milestones, and collaborate with your team.
          </p>
        </div>
        <Button
          leftIcon={Plus}
          onClick={() => {
            setEditingProject(null);
            setModalOpen(true);
          }}
        >
          New Project
        </Button>
      </div>

      {/* Filters toolbar */}
      <Card className="p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <Input
          icon={Search}
          placeholder="Search projects by name, key, or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          containerClass="flex-1"
        />
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            containerClass="w-36"
          >
            <option value="all" className="bg-slate-900">
              All Status
            </option>
            {PROJECT_STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value} className="bg-slate-900">
                {o.label}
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
            {PRIORITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value} className="bg-slate-900">
                {o.label}
              </option>
            ))}
          </Select>

          <div className="flex items-center p-1 rounded-xl bg-slate-200/50 dark:bg-slate-900/60 border border-white/10">
            <button
              onClick={() => setView('grid')}
              className={`p-1.5 rounded-lg transition-colors ${
                view === 'grid' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
              title="Grid view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setView('list')}
              className={`p-1.5 rounded-lg transition-colors ${
                view === 'list' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
              title="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-56 w-full rounded-2xl" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description="Create your first project or adjust your search filters to explore existing workspaces."
          actionLabel="Create Project"
          onAction={() => {
            setEditingProject(null);
            setModalOpen(true);
          }}
        />
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {projects.map((project) => (
            <ProjectCard
              key={project._id}
              project={project}
              canManage={canManage(project)}
              onEdit={(p) => {
                setEditingProject(p);
                setModalOpen(true);
              }}
              onDelete={(p) => setDeletingProject(p)}
            />
          ))}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-white/[0.03]">
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Progress</th>
                  <th className="py-3 px-4">Team</th>
                  <th className="py-3 px-4">Deadline</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {projects.map((p) => (
                  <tr
                    key={p._id}
                    onClick={() => navigate(`/projects/${p._id}`)}
                    className="hover:bg-violet-500/[0.07] cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <span
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold text-white shrink-0"
                          style={{ backgroundColor: p.color || '#7c3aed' }}
                        >
                          {p.key}
                        </span>
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">{p.name}</p>
                          <p className="text-xs text-slate-400">{p.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <ProjectStatusBadge status={p.status} />
                    </td>
                    <td className="py-3.5 px-4">
                      <PriorityBadge priority={p.priority} />
                    </td>
                    <td className="py-3.5 px-4 w-44">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={p.progress || 0} color={p.color} height="h-1.5" />
                        <span className="text-xs font-semibold w-9 text-right">{p.progress}%</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <AvatarGroup users={p.members || []} max={4} size="xs" />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-400 whitespace-nowrap">
                      {formatDate(p.deadline)}
                    </td>
                    <td
                      className="py-3.5 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {canManage(p) && (
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditingProject(p);
                              setModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeletingProject(p)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <ProjectModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        project={editingProject}
        onSaved={() => fetchProjects()}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingProject)}
        onClose={() => setDeletingProject(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Project"
        message={`Delete "${deletingProject?.name}" along with all tasks, comments, and activity logs? This cannot be undone.`}
      />
    </div>
  );
};

export default ProjectsPage;

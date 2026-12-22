import { useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, Edit3, Trash2, AlertCircle } from 'lucide-react';
import Card from '../ui/Card';
import { PriorityBadge, ProjectStatusBadge } from '../ui/Badge';
import { AvatarGroup } from '../ui/Avatar';
import ProgressBar from '../ui/ProgressBar';
import { formatDate } from '../../utils/formatters';

export const ProjectCard = ({ project, onEdit, onDelete, canManage }) => {
  const navigate = useNavigate();
  const stats = project.taskStats || { total: 0, completed: 0, overdue: 0 };

  return (
    <Card
      hover
      glow
      onClick={() => navigate(`/projects/${project._id}`)}
      className="p-5 flex flex-col gap-4 relative overflow-hidden group"
    >
      {/* Top gradient accent bar */}
      <div
        className="absolute top-0 left-0 right-0 h-1 opacity-85"
        style={{ background: `linear-gradient(90deg, ${project.color || '#7c3aed'}, #06b6d4)` }}
      />

      <div className="flex items-start justify-between gap-3 pt-1">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center font-display font-bold text-sm text-white shadow-lg shrink-0"
            style={{ backgroundColor: project.color || '#7c3aed' }}
          >
            {project.key}
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white truncate group-hover:text-violet-400 transition-colors">
              {project.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {project.category || 'Workspace'}
            </p>
          </div>
        </div>

        {canManage && (
          <div
            className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => onEdit?.(project)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10"
              title="Edit project"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => onDelete?.(project)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
              title="Delete project"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 min-h-[34px]">
        {project.description || 'No description provided yet.'}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <ProjectStatusBadge status={project.status} />
        <PriorityBadge priority={project.priority} />
        {stats.overdue > 0 && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/25">
            <AlertCircle className="w-3 h-3" /> {stats.overdue} overdue
          </span>
        )}
      </div>

      <ProgressBar value={project.progress || 0} color={project.color} showLabel />

      <div className="flex items-center justify-between pt-2 border-t border-slate-200/50 dark:border-white/10">
        <AvatarGroup users={project.members || []} max={4} size="xs" />

        <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            {stats.completed}/{stats.total}
          </span>
          {project.deadline && (
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-cyan-400" />
              {formatDate(project.deadline)}
            </span>
          )}
        </div>
      </div>
    </Card>
  );
};

export default ProjectCard;

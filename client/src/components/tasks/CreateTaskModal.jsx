import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Input, Select, Textarea } from '../ui/Input';
import Avatar from '../ui/Avatar';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { KANBAN_COLUMNS, LABEL_PRESETS, PRIORITY_OPTIONS } from '../../utils/constants';

export const CreateTaskModal = ({
  isOpen,
  onClose,
  defaultProjectId = '',
  defaultStatus = 'todo',
  defaultDueDate = '',
  onCreated,
}) => {
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    project: defaultProjectId,
    title: '',
    description: '',
    status: defaultStatus,
    priority: 'medium',
    dueDate: defaultDueDate,
    estimatedHours: '',
    assignees: [],
    labels: [],
    tags: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setForm({
      project: defaultProjectId,
      title: '',
      description: '',
      status: defaultStatus || 'todo',
      priority: 'medium',
      dueDate: defaultDueDate || '',
      estimatedHours: '',
      assignees: [],
      labels: [],
      tags: '',
    });

    Promise.all([api.get('/projects'), api.get('/users')])
      .then(([pRes, uRes]) => {
        const list = pRes.data.projects || [];
        setProjects(list);
        setUsers(uRes.data.users || []);
        if (!defaultProjectId && list.length > 0) {
          setForm((prev) => ({ ...prev, project: list[0]._id }));
        }
      })
      .catch(() => {});
  }, [isOpen, defaultProjectId, defaultStatus, defaultDueDate]);

  const toggleAssignee = (uid) => {
    setForm((prev) => ({
      ...prev,
      assignees: prev.assignees.includes(uid)
        ? prev.assignees.filter((id) => id !== uid)
        : [...prev.assignees, uid],
    }));
  };

  const toggleLabel = (preset) => {
    setForm((prev) => {
      const exists = prev.labels.some((l) => l.name === preset.name);
      return {
        ...prev,
        labels: exists
          ? prev.labels.filter((l) => l.name !== preset.name)
          : [...prev.labels, preset],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.project) nextErrors.project = 'Please select a project.';
    if (!form.title.trim() || form.title.trim().length < 2) {
      nextErrors.title = 'Task title must be at least 2 characters.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        project: form.project,
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        dueDate: form.dueDate || null,
        estimatedHours: Number(form.estimatedHours) || 0,
        assignees: form.assignees,
        labels: form.labels,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };

      const { data } = await api.post('/tasks', payload);
      toast.success(`Task ${data.task.taskKey} created!`);
      onCreated?.(data.task);
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to create task.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title="Create New Task"
      subtitle="Add a deliverable to any Kanban column and notify assignees in real time."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={saving}>
            Create Task
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Project *"
            value={form.project}
            error={errors.project}
            onChange={(e) => setForm({ ...form, project: e.target.value })}
          >
            <option value="" className="bg-slate-900">
              Select a project
            </option>
            {projects.map((p) => (
              <option key={p._id} value={p._id} className="bg-slate-900">
                {p.name} ({p.key})
              </option>
            ))}
          </Select>

          <Select
            label="Column Status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            options={KANBAN_COLUMNS.map((c) => ({ value: c.id, label: c.title }))}
          />
        </div>

        <Input
          label="Task Title *"
          placeholder="e.g. Implement real-time notification badge"
          value={form.title}
          error={errors.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />

        <Textarea
          label="Description"
          rows={3}
          placeholder="Describe acceptance criteria, links, or implementation notes..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Select
            label="Priority"
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
            options={PRIORITY_OPTIONS}
          />
          <Input
            label="Due Date"
            type="date"
            value={form.dueDate}
            onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
          />
          <Input
            label="Est. Hours"
            type="number"
            min="0"
            step="0.5"
            placeholder="e.g. 6"
            value={form.estimatedHours}
            onChange={(e) => setForm({ ...form, estimatedHours: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Labels
          </label>
          <div className="flex flex-wrap gap-1.5">
            {LABEL_PRESETS.map((preset) => {
              const active = form.labels.some((l) => l.name === preset.name);
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => toggleLabel(preset)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold transition-all border"
                  style={{
                    backgroundColor: active ? `${preset.color}30` : 'transparent',
                    borderColor: active ? preset.color : 'rgba(148,163,184,0.22)',
                    color: active ? preset.color : '#94a3b8',
                  }}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>

        <Input
          label="Tags (comma-separated)"
          placeholder="socket.io, sprint-4, frontend"
          value={form.tags}
          onChange={(e) => setForm({ ...form, tags: e.target.value })}
        />

        {users.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Assign Team Members
            </label>
            <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-2 rounded-xl bg-slate-200/40 dark:bg-slate-900/50 border border-slate-200/60 dark:border-white/10">
              {users.map((u) => {
                const selected = form.assignees.includes(u._id);
                return (
                  <button
                    key={u._id}
                    type="button"
                    onClick={() => toggleAssignee(u._id)}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                      selected
                        ? 'bg-violet-600/25 border-violet-500/60 text-white'
                        : 'bg-white/5 border-white/10 text-slate-500 dark:text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <Avatar user={u} size="xs" />
                    <span>{u.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
};

export default CreateTaskModal;

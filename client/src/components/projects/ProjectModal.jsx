import { useEffect, useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Input, Select, Textarea } from '../ui/Input';
import Avatar from '../ui/Avatar';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { PRIORITY_OPTIONS, PROJECT_COLORS, PROJECT_STATUS_OPTIONS } from '../../utils/constants';
import { formatDateInputValue } from '../../utils/formatters';

export const ProjectModal = ({ isOpen, onClose, project = null, onSaved }) => {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    name: '',
    key: '',
    description: '',
    category: 'Product',
    color: '#7c3aed',
    status: 'active',
    priority: 'medium',
    deadline: '',
    manager: '',
    members: [],
    tags: '',
  });

  useEffect(() => {
    if (!isOpen) return;
    api
      .get('/users')
      .then(({ data }) => setUsers(data.users || []))
      .catch(() => {});

    if (project) {
      setForm({
        name: project.name || '',
        key: project.key || '',
        description: project.description || '',
        category: project.category || 'Product',
        color: project.color || '#7c3aed',
        status: project.status || 'active',
        priority: project.priority || 'medium',
        deadline: formatDateInputValue(project.deadline),
        manager: project.manager?._id || project.manager || '',
        members: (project.members || []).map((m) => m._id || m),
        tags: (project.tags || []).join(', '),
      });
    } else {
      setForm({
        name: '',
        key: '',
        description: '',
        category: 'SaaS Platform',
        color: '#7c3aed',
        status: 'active',
        priority: 'medium',
        deadline: '',
        manager: '',
        members: [],
        tags: '',
      });
    }
    setErrors({});
  }, [isOpen, project]);

  const toggleMember = (uid) => {
    setForm((prev) => ({
      ...prev,
      members: prev.members.includes(uid)
        ? prev.members.filter((id) => id !== uid)
        : [...prev.members, uid],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = 'Project name must be at least 2 characters.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        key: form.key.trim().toUpperCase(),
        deadline: form.deadline || null,
        manager: form.manager || undefined,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };

      const { data } = project
        ? await api.put(`/projects/${project._id}`, payload)
        : await api.post('/projects', payload);

      toast.success(project ? 'Project updated!' : 'Project created!');
      onSaved?.(data.project);
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to save project.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={project ? 'Edit Project' : 'Create New Project'}
      subtitle="Organize deliverables, assign a project manager, and invite collaborators."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={saving}>
            {project ? 'Save Changes' : 'Create Project'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Project Name *"
            placeholder="e.g. TaskFlow Cloud 2.0"
            value={form.name}
            error={errors.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            containerClass="sm:col-span-2"
          />
          <Input
            label="Project Key"
            placeholder="e.g. TFC"
            maxLength={8}
            value={form.key}
            onChange={(e) => setForm({ ...form, key: e.target.value.toUpperCase() })}
          />
        </div>

        <Textarea
          label="Description"
          rows={3}
          placeholder="Outline the scope, goals, and key milestones..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Select
            label="Status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            options={PROJECT_STATUS_OPTIONS}
          />
          <Select
            label="Priority"
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
            options={PRIORITY_OPTIONS}
          />
          <Input
            label="Category"
            placeholder="Product"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          />
          <Input
            label="Deadline"
            type="date"
            value={form.deadline}
            onChange={(e) => setForm({ ...form, deadline: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Project Manager"
            value={form.manager}
            onChange={(e) => setForm({ ...form, manager: e.target.value })}
          >
            <option value="" className="bg-slate-900">
              Default (You)
            </option>
            {users.map((u) => (
              <option key={u._id} value={u._id} className="bg-slate-900">
                {u.name} ({u.role})
              </option>
            ))}
          </Select>

          <Input
            label="Tags (comma-separated)"
            placeholder="React, Node.js, Flagship"
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Accent Color
          </label>
          <div className="flex flex-wrap gap-2.5">
            {PROJECT_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setForm({ ...form, color })}
                className={`w-8 h-8 rounded-xl transition-transform ${
                  form.color === color ? 'ring-2 ring-white scale-110 shadow-lg' : 'opacity-75 hover:opacity-100'
                }`}
                style={{ backgroundColor: color }}
                aria-label={`Select color ${color}`}
              />
            ))}
          </div>
        </div>

        {!project && users.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Add Team Members
            </label>
            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 rounded-xl bg-slate-200/40 dark:bg-slate-900/50 border border-slate-200/60 dark:border-white/10">
              {users.map((u) => {
                const selected = form.members.includes(u._id);
                return (
                  <button
                    key={u._id}
                    type="button"
                    onClick={() => toggleMember(u._id)}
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

export default ProjectModal;

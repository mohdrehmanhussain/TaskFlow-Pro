import { useEffect, useState } from 'react';
import { UserPlus, Copy, Check } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { Input, Select } from '../ui/Input';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { isValidEmail } from '../../utils/validators';

export const InviteMemberModal = ({ isOpen, onClose, defaultProjectId = '', onInvited }) => {
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tempPassword, setTempPassword] = useState('');
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'member',
    jobTitle: '',
    department: 'Engineering',
    projectId: defaultProjectId,
  });

  useEffect(() => {
    if (!isOpen) return;
    setTempPassword('');
    setCopied(false);
    setForm((prev) => ({ ...prev, projectId: defaultProjectId }));
    api
      .get('/projects')
      .then(({ data }) => setProjects(data.projects || []))
      .catch(() => {});
  }, [isOpen, defaultProjectId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isValidEmail(form.email)) {
      toast.error('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/team/invite', form);
      toast.success(data.message || 'Team member invited!');
      if (data.tempPassword) {
        setTempPassword(data.tempPassword);
      } else {
        onClose();
      }
      onInvited?.(data.member);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to invite team member.'));
    } finally {
      setLoading(false);
    }
  };

  const copyTempPassword = () => {
    navigator.clipboard?.writeText(tempPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      title="Invite Team Member"
      subtitle="Add an existing collaborator or create an account and assign them to a project."
      footer={
        tempPassword ? (
          <Button onClick={onClose}>Done</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} loading={loading} leftIcon={UserPlus}>
              Send Invite
            </Button>
          </>
        )
      }
    >
      {tempPassword ? (
        <div className="space-y-4 text-center py-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
            <Check className="w-6 h-6" />
          </div>
          <h4 className="font-display font-bold text-lg text-slate-900 dark:text-white">
            Collaborator Account Ready!
          </h4>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Share these temporary credentials with <strong>{form.email}</strong>:
          </p>
          <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-900/70 border border-white/10 font-mono text-sm text-cyan-300">
            <span>{tempPassword}</span>
            <button
              onClick={copyTempPassword}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300"
              title="Copy password"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full Name (required for new users)"
            placeholder="Alex Rivera"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            label="Email Address *"
            type="email"
            placeholder="alex@company.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Job Title"
              placeholder="Frontend Engineer"
              value={form.jobTitle}
              onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
            />
            <Input
              label="Department"
              placeholder="Engineering"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              options={[
                { value: 'member', label: 'Member' },
                { value: 'manager', label: 'Manager' },
              ]}
            />
            <Select
              label="Assign to Project (optional)"
              value={form.projectId}
              onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            >
              <option value="" className="bg-slate-900">
                No specific project
              </option>
              {projects.map((p) => (
                <option key={p._id} value={p._id} className="bg-slate-900">
                  {p.name} ({p.key})
                </option>
              ))}
            </Select>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default InviteMemberModal;

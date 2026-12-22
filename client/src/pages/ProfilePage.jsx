import { useEffect, useRef, useState } from 'react';
import { Camera, Save, Lock, Mail, Briefcase, MapPin, Phone } from 'lucide-react';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import { Input, Textarea } from '../components/ui/Input';
import { RoleBadge } from '../components/ui/Badge';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PROJECT_COLORS } from '../utils/constants';

export const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);

  const [form, setForm] = useState({
    name: '',
    jobTitle: '',
    department: '',
    location: '',
    phone: '',
    bio: '',
    avatarColor: '#7c3aed',
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [stats, setStats] = useState({ projects: 0, assignedTasks: 0, completedTasks: 0 });

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [changingPass, setChangingPass] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      jobTitle: user.jobTitle || '',
      department: user.department || '',
      location: user.location || '',
      phone: user.phone || '',
      bio: user.bio || '',
      avatarColor: user.avatarColor || '#7c3aed',
    });

    api
      .get(`/users/${user._id}`)
      .then(({ data }) => {
        if (data.stats) setStats(data.stats);
      })
      .catch(() => {});
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put('/users/profile', form);
      updateUser(data.user);
      toast.success('Profile updated!');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      const { data } = await api.post('/users/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUser(data.user);
      toast.success('Profile picture uploaded!');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to upload image.'));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!passwords.currentPassword || passwords.newPassword.length < 6) {
      toast.error('Enter your current password and a new password (6+ chars).');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }

    setChangingPass(true);
    try {
      const { data } = await api.put('/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success(data.message);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update password.'));
    } finally {
      setChangingPass(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl">My Profile</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage your public identity, profile picture, and account security.
        </p>
      </div>

      {/* Hero card */}
      <Card className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div className="flex items-center gap-5">
          <div className="relative">
            <Avatar user={{ ...user, avatarColor: form.avatarColor }} size="xl" showStatus isOnline />
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={handleAvatarUpload}
            />
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-violet-600 hover:bg-violet-500 text-white flex items-center justify-center shadow-glow border-2 border-slate-950 transition-colors"
              title="Upload profile picture"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <div>
            <h2 className="font-display font-bold text-xl">{user?.name}</h2>
            <p className="text-sm text-slate-400 flex items-center gap-1.5 mt-0.5">
              <Mail className="w-3.5 h-3.5 text-cyan-400" /> {user?.email}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <RoleBadge role={user?.role} />
              <span className="text-xs text-slate-400">{form.jobTitle}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 text-center w-full sm:w-auto">
          <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10">
            <p className="text-xl font-display font-bold text-violet-400">{stats.projects}</p>
            <p className="text-[11px] text-slate-400">Projects</p>
          </div>
          <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10">
            <p className="text-xl font-display font-bold text-blue-400">{stats.assignedTasks}</p>
            <p className="text-[11px] text-slate-400">Assigned</p>
          </div>
          <div className="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10">
            <p className="text-xl font-display font-bold text-emerald-400">
              {stats.completedTasks}
            </p>
            <p className="text-[11px] text-slate-400">Completed</p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile details form */}
        <Card className="lg:col-span-2 p-6">
          <h3 className="font-display font-bold text-base mb-4">Profile Details</h3>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <Input
                label="Job Title"
                icon={Briefcase}
                value={form.jobTitle}
                onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Department"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              />
              <Input
                label="Location"
                icon={MapPin}
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
              <Input
                label="Phone"
                icon={Phone}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>

            <Textarea
              label="Bio"
              rows={3}
              placeholder="Tell your team a bit about what you focus on..."
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Avatar Fallback Color
              </label>
              <div className="flex flex-wrap gap-2">
                {PROJECT_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setForm({ ...form, avatarColor: color })}
                    className={`w-7 h-7 rounded-full transition-transform ${
                      form.avatarColor === color ? 'ring-2 ring-white scale-110' : 'opacity-75'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" loading={saving} leftIcon={Save}>
                Save Profile
              </Button>
            </div>
          </form>
        </Card>

        {/* Security / Change Password */}
        <Card className="p-6">
          <h3 className="font-display font-bold text-base flex items-center gap-2 mb-4">
            <Lock className="w-4 h-4 text-cyan-400" /> Security
          </h3>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <Input
              label="Current Password"
              type="password"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            />
            <Input
              label="New Password"
              type="password"
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            />
            <Input
              label="Confirm New Password"
              type="password"
              value={passwords.confirmPassword}
              onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
            />
            <Button type="submit" loading={changingPass} className="w-full" variant="secondary">
              Update Password
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default ProfilePage;

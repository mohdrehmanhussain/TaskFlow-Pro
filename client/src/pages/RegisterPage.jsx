import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Mail, Lock, Briefcase, Sparkles, ArrowRight, Eye, EyeOff } from 'lucide-react';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import { getPasswordStrength, isValidEmail } from '../utils/validators';

export const RegisterPage = () => {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    jobTitle: '',
    department: 'Engineering',
    password: '',
    confirmPassword: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const strength = getPasswordStrength(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (form.name.trim().length < 2) nextErrors.name = 'Name must be at least 2 characters.';
    if (!isValidEmail(form.email)) nextErrors.email = 'Please enter a valid email address.';
    if (form.password.length < 6) nextErrors.password = 'Password must be at least 6 characters.';
    if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        jobTitle: form.jobTitle.trim() || 'Team Member',
        department: form.department.trim() || 'Engineering',
      });
      toast.success('Welcome to TaskFlow Pro!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center app-ambient-bg grid-pattern px-4 py-10 relative overflow-hidden">
      <div className="pointer-events-none fixed top-0 right-1/4 w-96 h-96 rounded-full bg-violet-600/20 blur-[130px]" />
      <div className="pointer-events-none fixed bottom-0 left-1/4 w-96 h-96 rounded-full bg-blue-500/15 blur-[130px]" />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-lg glass-panel-strong rounded-3xl border border-white/15 p-7 sm:p-8 shadow-2xl relative z-10"
      >
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 via-blue-500 to-cyan-400 flex items-center justify-center shadow-glow">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-bold text-xl tracking-tight text-slate-900 dark:text-white">
            TaskFlow <span className="gradient-text">Pro</span>
          </span>
        </Link>

        <div className="text-center mb-6">
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Create your workspace account
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Collaborate with your team across projects in real time
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full Name *"
            icon={User}
            placeholder="Alex Rivera"
            value={form.name}
            error={errors.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />

          <Input
            label="Email Address *"
            type="email"
            icon={Mail}
            placeholder="alex@company.com"
            value={form.email}
            error={errors.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Job Title"
              icon={Briefcase}
              placeholder="Full-Stack Developer"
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

          <div>
            <Input
              label="Password *"
              type={showPass ? 'text' : 'password'}
              icon={Lock}
              placeholder="Minimum 6 characters"
              value={form.password}
              error={errors.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="text-slate-400 hover:text-slate-200 p-1"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />
            {form.password && (
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className={`h-full flex-1 rounded-full transition-colors ${
                        i <= strength.score ? strength.color : 'bg-transparent'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-semibold text-slate-400">{strength.label}</span>
              </div>
            )}
          </div>

          <Input
            label="Confirm Password *"
            type={showPass ? 'text' : 'password'}
            icon={Lock}
            placeholder="Re-enter your password"
            value={form.confirmPassword}
            error={errors.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          />

          <Button type="submit" loading={loading} rightIcon={ArrowRight} className="w-full py-3">
            Create Account
          </Button>
        </form>

        <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-violet-400 hover:text-violet-300">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default RegisterPage;

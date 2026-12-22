import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, Sparkles, ArrowRight, KeyRound } from 'lucide-react';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../services/api';
import { isValidEmail } from '../utils/validators';

export const LoginPage = () => {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Forgot password modal
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [sendingReset, setSendingReset] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!isValidEmail(email)) nextErrors.email = 'Enter a valid email address.';
    if (!password) nextErrors.password = 'Password is required.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      const data = await login(email.trim(), password);
      toast.success(data.message || 'Signed in successfully!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password123!');
    setErrors({});
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!isValidEmail(resetEmail)) {
      toast.error('Please enter a valid email address.');
      return;
    }
    setSendingReset(true);
    setDevResetUrl('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email: resetEmail.trim() });
      toast.success(data.message);
      if (data.devResetUrl) {
        setDevResetUrl(data.devResetUrl);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not process password reset request.'));
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center app-ambient-bg grid-pattern px-4 py-10 relative overflow-hidden">
      <div className="pointer-events-none fixed top-0 left-1/4 w-96 h-96 rounded-full bg-violet-600/20 blur-[130px]" />
      <div className="pointer-events-none fixed bottom-0 right-1/4 w-96 h-96 rounded-full bg-cyan-500/15 blur-[130px]" />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-md glass-panel-strong rounded-3xl border border-white/15 p-7 sm:p-8 shadow-2xl relative z-10"
      >
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 via-blue-500 to-cyan-400 flex items-center justify-center shadow-glow">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-bold text-xl tracking-tight text-slate-900 dark:text-white">
            TaskFlow <span className="gradient-text">Pro</span>
          </span>
        </Link>

        <div className="text-center mb-6">
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
            Welcome back
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Sign in to collaborate with your team in real time
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            icon={Mail}
            placeholder="you@company.com"
            value={email}
            error={errors.email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />

          <Input
            label="Password"
            type={showPass ? 'text' : 'password'}
            icon={Lock}
            placeholder="Enter your password"
            value={password}
            error={errors.password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            rightElement={
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                className="text-slate-400 hover:text-slate-200 p-1"
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
          />

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setResetEmail(email);
                setDevResetUrl('');
                setForgotOpen(true);
              }}
              className="text-xs font-semibold text-violet-400 hover:text-violet-300"
            >
              Forgot password?
            </button>
          </div>

          <Button type="submit" loading={loading} rightIcon={ArrowRight} className="w-full py-3">
            Sign In
          </Button>
        </form>

        {/* Demo Quick Fill */}
        <div className="mt-6 pt-5 border-t border-slate-200/50 dark:border-white/10">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center mb-2.5">
            Demo Accounts (Quick Fill)
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Admin', email: 'admin@taskflow.pro' },
              { label: 'Manager', email: 'sophia@taskflow.pro' },
              { label: 'Developer', email: 'priya@taskflow.pro' },
            ].map((demo) => (
              <button
                key={demo.email}
                type="button"
                onClick={() => quickFill(demo.email)}
                className="py-1.5 px-2 rounded-xl text-[11px] font-semibold bg-slate-200/50 dark:bg-white/[0.05] hover:bg-violet-500/20 border border-slate-300/50 dark:border-white/10 text-slate-700 dark:text-slate-200 transition-colors"
              >
                {demo.label}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-center text-slate-400 mt-2">
            Password: <span className="font-mono text-cyan-400">Password123!</span> (after running{' '}
            <span className="font-mono">npm run seed</span>)
          </p>
        </div>

        <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="font-semibold text-violet-400 hover:text-violet-300">
            Create one now
          </Link>
        </p>
      </motion.div>

      {/* Forgot Password Modal */}
      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        size="sm"
        title="Reset your password"
        subtitle="We'll generate a secure password reset link valid for 30 minutes."
        footer={
          <>
            <Button variant="secondary" onClick={() => setForgotOpen(false)}>
              Close
            </Button>
            <Button leftIcon={KeyRound} loading={sendingReset} onClick={handleForgotSubmit}>
              Send Reset Link
            </Button>
          </>
        }
      >
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <Input
            label="Account Email"
            type="email"
            icon={Mail}
            placeholder="you@company.com"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
          />
          {devResetUrl && (
            <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs space-y-1">
              <p className="font-semibold text-cyan-300">Development Reset Link (SMTP disabled):</p>
              <a
                href={devResetUrl}
                className="block break-all text-violet-300 underline hover:text-white"
              >
                {devResetUrl}
              </a>
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
};

export default LoginPage;

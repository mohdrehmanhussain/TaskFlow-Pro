import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 text-white shadow-lg shadow-violet-600/25 hover:shadow-violet-500/40 hover:brightness-110 border border-white/10',
  secondary:
    'glass-panel text-slate-900 dark:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 border border-slate-300/60 dark:border-white/10',
  ghost:
    'bg-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white',
  danger:
    'bg-rose-600/90 hover:bg-rose-500 text-white border border-rose-400/25 shadow-lg shadow-rose-600/20',
  success:
    'bg-emerald-600/90 hover:bg-emerald-500 text-white border border-emerald-400/25 shadow-lg shadow-emerald-600/20',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-6 py-3 text-base rounded-xl gap-2.5',
  icon: 'p-2 rounded-xl',
};

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = '',
  type = 'button',
  ...props
}) => {
  return (
    <motion.button
      type={type}
      whileHover={disabled || loading ? undefined : { scale: 1.015 }}
      whileTap={disabled || loading ? undefined : { scale: 0.975 }}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold transition-all duration-200 disabled:opacity-55 disabled:cursor-not-allowed select-none ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : LeftIcon ? (
        <LeftIcon className="w-4 h-4 shrink-0" />
      ) : null}
      {children}
      {!loading && RightIcon ? <RightIcon className="w-4 h-4 shrink-0" /> : null}
    </motion.button>
  );
};

export default Button;

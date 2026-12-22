import { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, Bell, X } from 'lucide-react';

const ToastContext = createContext(null);

const TYPE_STYLES = {
  success: {
    icon: CheckCircle2,
    border: 'border-emerald-500/40',
    iconColor: 'text-emerald-400',
    glow: 'shadow-[0_12px_35px_-10px_rgba(16,185,129,0.35)]',
  },
  error: {
    icon: AlertCircle,
    border: 'border-rose-500/40',
    iconColor: 'text-rose-400',
    glow: 'shadow-[0_12px_35px_-10px_rgba(244,63,94,0.35)]',
  },
  info: {
    icon: Info,
    border: 'border-blue-500/40',
    iconColor: 'text-blue-400',
    glow: 'shadow-[0_12px_35px_-10px_rgba(59,130,246,0.35)]',
  },
  notification: {
    icon: Bell,
    border: 'border-violet-500/45',
    iconColor: 'text-violet-400',
    glow: 'shadow-[0_12px_35px_-10px_rgba(124,58,237,0.45)]',
  },
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, message, type = 'info', duration = 4000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, title, message, type }]);
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
      return id;
    },
    [dismiss]
  );

  const toast = {
    success: (message, title) => showToast({ type: 'success', message, title }),
    error: (message, title) => showToast({ type: 'error', message, title, duration: 5000 }),
    info: (message, title) => showToast({ type: 'info', message, title }),
    notification: (message, title) => showToast({ type: 'notification', message, title, duration: 5000 }),
    show: showToast,
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-5 right-5 z-[120] flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0">
        <AnimatePresence>
          {toasts.map((t) => {
            const style = TYPE_STYLES[t.type] || TYPE_STYLES.info;
            const Icon = style.icon;
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className={`pointer-events-auto glass-panel-strong rounded-2xl border ${style.border} ${style.glow} p-3.5 flex items-start gap-3`}
              >
                <div className={`mt-0.5 shrink-0 ${style.iconColor}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  {t.title && (
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-900 dark:text-white mb-0.5">
                      {t.title}
                    </p>
                  )}
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-snug break-words">
                    {t.message}
                  </p>
                </div>
                <button
                  onClick={() => dismiss(t.id)}
                  className="shrink-0 text-slate-400 hover:text-slate-200 transition-colors"
                  aria-label="Close notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};

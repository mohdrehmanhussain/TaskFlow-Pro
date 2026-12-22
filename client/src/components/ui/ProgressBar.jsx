import { motion } from 'framer-motion';

export const ProgressBar = ({ value = 0, color, height = 'h-2', showLabel = false }) => {
  const safeValue = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Progress</span>
          <span className="font-semibold text-slate-900 dark:text-white">{safeValue}%</span>
        </div>
      )}
      <div className={`w-full ${height} rounded-full bg-slate-200 dark:bg-slate-800/90 overflow-hidden`}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${safeValue}%` }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="h-full rounded-full"
          style={{
            background:
              color || 'linear-gradient(90deg, #7c3aed 0%, #3b82f6 55%, #06b6d4 100%)',
          }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;

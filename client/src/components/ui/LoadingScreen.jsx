import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

export const LoadingScreen = ({ message = 'Loading your workspace...' }) => (
  <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#050816] app-ambient-bg text-white relative overflow-hidden">
    <div className="absolute w-96 h-96 rounded-full bg-violet-600/20 blur-[120px] animate-pulse-slow" />
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative z-10 flex flex-col items-center gap-5"
    >
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 9, ease: 'linear' }}
        className="p-0.5 rounded-2xl bg-gradient-to-tr from-violet-600 via-blue-500 to-cyan-400 shadow-glow"
      >
        <div className="w-16 h-16 rounded-[14px] bg-slate-950 flex items-center justify-center">
          <Sparkles className="w-8 h-8 text-cyan-300" />
        </div>
      </motion.div>
      <div className="text-center">
        <h2 className="text-xl font-display font-bold tracking-tight gradient-text">TaskFlow Pro</h2>
        <p className="text-sm text-slate-400 mt-1">{message}</p>
      </div>
      <div className="w-44 h-1 rounded-full bg-slate-800 overflow-hidden">
        <motion.div
          initial={{ x: '-100%' }}
          animate={{ x: '200%' }}
          transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
          className="h-full w-1/2 rounded-full bg-gradient-to-r from-violet-500 via-blue-500 to-cyan-400"
        />
      </div>
    </motion.div>
  </div>
);

export default LoadingScreen;

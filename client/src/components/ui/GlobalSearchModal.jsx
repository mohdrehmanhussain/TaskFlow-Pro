import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, FolderKanban, CheckSquare, Users, Loader2, ArrowRight } from 'lucide-react';
import api from '../../services/api';
import Avatar from './Avatar';
import { PriorityBadge } from './Badge';

export const GlobalSearchModal = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ projects: [], tasks: [], users: [] });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
      setResults({ projects: [], tasks: [], users: [] });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ projects: [], tasks: [], users: [] });
      return undefined;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/search', { params: { q: query.trim() } });
        if (data.success) {
          setResults({
            projects: data.projects || [],
            tasks: data.tasks || [],
            users: data.users || [],
          });
        }
      } catch {
        // Ignore transient errors
      } finally {
        setLoading(false);
      }
    }, 260);

    return () => clearTimeout(timer);
  }, [query]);

  const goTo = (path) => {
    onClose();
    navigate(path);
  };

  const hasResults =
    results.projects.length > 0 || results.tasks.length > 0 || results.users.length > 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[110] flex items-start justify-center pt-[12vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            className="relative z-10 w-full max-w-2xl glass-panel-strong rounded-3xl border border-white/15 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-200/60 dark:border-white/10">
              <Search className="w-5 h-5 text-violet-400 shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects, tasks, keys (e.g. TFC-3), or team members..."
                className="flex-1 bg-transparent text-sm sm:text-base outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
              />
              {loading && <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />}
              <kbd className="hidden sm:inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-200 dark:bg-white/10 text-slate-500 dark:text-slate-300">
                ESC
              </kbd>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
              {!query.trim() ? (
                <p className="text-center text-sm text-slate-400 py-8">
                  Type to search across your entire TaskFlow Pro workspace.
                </p>
              ) : !loading && !hasResults ? (
                <p className="text-center text-sm text-slate-400 py-8">
                  No results found for "{query}".
                </p>
              ) : (
                <>
                  {results.projects.length > 0 && (
                    <div>
                      <p className="px-3 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <FolderKanban className="w-3.5 h-3.5" /> Projects
                      </p>
                      {results.projects.map((p) => (
                        <button
                          key={p._id}
                          onClick={() => goTo(`/projects/${p._id}`)}
                          className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-violet-500/10 text-left transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
                              style={{ backgroundColor: p.color || '#7c3aed' }}
                            >
                              {p.key}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                {p.name}
                              </p>
                              <p className="text-xs text-slate-400">{p.progress}% complete</p>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-400" />
                        </button>
                      ))}
                    </div>
                  )}

                  {results.tasks.length > 0 && (
                    <div>
                      <p className="px-3 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <CheckSquare className="w-3.5 h-3.5" /> Tasks
                      </p>
                      {results.tasks.map((t) => (
                        <button
                          key={t._id}
                          onClick={() =>
                            goTo(`/projects/${t.project?._id || t.project}?task=${t._id}`)
                          }
                          className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-blue-500/10 text-left transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-mono text-cyan-400">
                                {t.taskKey}
                              </span>
                              <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                {t.title}
                              </p>
                            </div>
                            <p className="text-xs text-slate-400">{t.project?.name}</p>
                          </div>
                          <PriorityBadge priority={t.priority} />
                        </button>
                      ))}
                    </div>
                  )}

                  {results.users.length > 0 && (
                    <div>
                      <p className="px-3 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" /> Team Members
                      </p>
                      {results.users.map((u) => (
                        <button
                          key={u._id}
                          onClick={() => goTo('/team')}
                          className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-cyan-500/10 text-left transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar user={u} size="sm" showStatus />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                {u.name}
                              </p>
                              <p className="text-xs text-slate-400 truncate">{u.jobTitle}</p>
                            </div>
                          </div>
                          <span className="text-xs text-slate-400 hidden sm:inline">{u.email}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default GlobalSearchModal;

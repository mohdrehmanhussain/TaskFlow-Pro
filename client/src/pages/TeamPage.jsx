import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Search, Mail, MapPin, Briefcase, CheckCircle2, AlertCircle } from 'lucide-react';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Avatar from '../components/ui/Avatar';
import { Input } from '../components/ui/Input';
import { RoleBadge } from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import ProgressBar from '../components/ui/ProgressBar';
import { Skeleton } from '../components/ui/Skeleton';
import InviteMemberModal from '../components/team/InviteMemberModal';
import api, { getErrorMessage } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';

export const TeamPage = () => {
  const { isUserOnline, onlineUsers } = useSocket();
  const toast = useToast();

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);

  const fetchTeam = useCallback(async () => {
    try {
      const { data } = await api.get('/team');
      if (data.success) setMembers(data.members || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load team directory.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchTeam();
  }, [fetchTeam]);

  const filtered = members.filter((m) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q) ||
      (m.jobTitle || '').toLowerCase().includes(q) ||
      (m.department || '').toLowerCase().includes(q)
    );
  });

  const onlineCount = members.filter((m) => isUserOnline(m._id) || m.isOnline).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl">Team Members</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {members.length} collaborators ·{' '}
            <span className="text-emerald-400 font-semibold">
              {Math.max(onlineCount, onlineUsers.length)} online now
            </span>
          </p>
        </div>
        <Button leftIcon={UserPlus} onClick={() => setInviteOpen(true)}>
          Invite Member
        </Button>
      </div>

      <Card className="p-4">
        <Input
          icon={Search}
          placeholder="Search team by name, email, role, or department..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-56 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((member) => {
            const online = isUserOnline(member._id) || member.isOnline;
            return (
              <Card
                key={member._id}
                hover
                glow
                onClick={() => setSelectedMember(member)}
                className="p-5 flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar user={member} size="lg" showStatus isOnline={online} />
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-base truncate">{member.name}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {member.jobTitle || 'Team Member'}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <RoleBadge role={member.role} />
                        <span
                          className={`text-[10px] font-semibold ${
                            online ? 'text-emerald-400' : 'text-slate-400'
                          }`}
                        >
                          {online ? 'Online' : 'Offline'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <p className="flex items-center gap-2 truncate">
                    <Mail className="w-3.5 h-3.5 text-cyan-400 shrink-0" /> {member.email}
                  </p>
                  <p className="flex items-center gap-2 truncate">
                    <Briefcase className="w-3.5 h-3.5 text-violet-400 shrink-0" />{' '}
                    {member.department || 'Engineering'}
                  </p>
                  {member.location && (
                    <p className="flex items-center gap-2 truncate">
                      <MapPin className="w-3.5 h-3.5 text-pink-400 shrink-0" /> {member.location}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-200/50 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Completion rate</span>
                    <strong className="text-slate-900 dark:text-white">
                      {member.stats?.completionRate || 0}%
                    </strong>
                  </div>
                  <ProgressBar value={member.stats?.completionRate || 0} height="h-1.5" />
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      {member.stats?.completedTasks || 0}/{member.stats?.totalTasks || 0} tasks
                    </span>
                    {member.stats?.overdueTasks > 0 && (
                      <span className="flex items-center gap-1 text-rose-400 font-semibold">
                        <AlertCircle className="w-3.5 h-3.5" /> {member.stats.overdueTasks} overdue
                      </span>
                    )}
                    <span>{member.stats?.projects || 0} projects</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Member Profile Modal */}
      <Modal
        isOpen={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        size="md"
        title={selectedMember?.name || 'Member Profile'}
        subtitle={selectedMember?.jobTitle}
      >
        {selectedMember && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar
                user={selectedMember}
                size="xl"
                showStatus
                isOnline={isUserOnline(selectedMember._id) || selectedMember.isOnline}
              />
              <div className="space-y-1">
                <RoleBadge role={selectedMember.role} />
                <p className="text-sm text-slate-500 dark:text-slate-300">{selectedMember.email}</p>
                <p className="text-xs text-slate-400">
                  {selectedMember.department}
                  {selectedMember.location ? ` · ${selectedMember.location}` : ''}
                </p>
              </div>
            </div>

            {selectedMember.bio && (
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedMember.bio}
              </p>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 text-center">
                <p className="text-xl font-display font-bold text-violet-400">
                  {selectedMember.stats?.projects || 0}
                </p>
                <p className="text-[11px] text-slate-400">Projects</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 text-center">
                <p className="text-xl font-display font-bold text-blue-400">
                  {selectedMember.stats?.totalTasks || 0}
                </p>
                <p className="text-[11px] text-slate-400">Assigned</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 text-center">
                <p className="text-xl font-display font-bold text-emerald-400">
                  {selectedMember.stats?.completedTasks || 0}
                </p>
                <p className="text-[11px] text-slate-400">Completed</p>
              </div>
            </div>

            {selectedMember.projectBadges?.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Active Projects
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedMember.projectBadges.map((p) => (
                    <span
                      key={p._id}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold text-white"
                      style={{ backgroundColor: p.color || '#7c3aed' }}
                    >
                      {p.key} · {p.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <InviteMemberModal
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onInvited={() => fetchTeam()}
      />
    </div>
  );
};

export default TeamPage;

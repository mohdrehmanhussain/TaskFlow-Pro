import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Trash2,
  Paperclip,
  Send,
  Reply,
  Download,
  X,
  MessageSquare,
  Save,
  CornerDownRight,
} from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Avatar from '../ui/Avatar';
import { Input, Select, Textarea } from '../ui/Input';
import ConfirmDialog from '../ui/ConfirmDialog';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import { KANBAN_COLUMNS, LABEL_PRESETS, PRIORITY_OPTIONS } from '../../utils/constants';
import {
  formatDateInputValue,
  formatFileSize,
  formatRelativeTime,
  resolveAssetUrl,
} from '../../utils/formatters';

const CommentItem = ({ comment, onReply, onDelete, currentUserId, isAdmin, depth = 0 }) => {
  const canDelete =
    isAdmin || String(comment.author?._id || comment.author) === String(currentUserId);

  return (
    <div className={`${depth > 0 ? 'ml-7 mt-2.5 pl-3 border-l border-violet-500/25' : ''}`}>
      <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-200/40 dark:bg-white/[0.035] border border-slate-200/50 dark:border-white/5">
        <Avatar user={comment.author} size="sm" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {comment.author?.name || 'User'}
              </span>
              <span className="text-[10px] text-slate-400">
                {formatRelativeTime(comment.createdAt)}
              </span>
            </div>
            <div className="flex items-center gap-1">
              {depth === 0 && (
                <button
                  onClick={() => onReply(comment)}
                  className="p-1 rounded-md text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10"
                  title="Reply"
                >
                  <Reply className="w-3.5 h-3.5" />
                </button>
              )}
              {canDelete && (
                <button
                  onClick={() => onDelete(comment._id)}
                  className="p-1 rounded-md text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                  title="Delete comment"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 mt-1 whitespace-pre-wrap break-words">
            {comment.content}
          </p>
        </div>
      </div>

      {comment.replies?.length > 0 && (
        <div className="space-y-2">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply._id}
              comment={reply}
              depth={depth + 1}
              onReply={onReply}
              onDelete={onDelete}
              currentUserId={currentUserId}
              isAdmin={isAdmin}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const TaskModal = ({ task, isOpen, onClose, onUpdated, onDeleted }) => {
  const { user, isAdmin } = useAuth();
  const { socket } = useSocket();
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [postingComment, setPostingComment] = useState(false);
  const [typingUser, setTypingUser] = useState(null);
  const [attachments, setAttachments] = useState([]);

  const loadComments = useCallback(async (taskId) => {
    try {
      const { data } = await api.get(`/comments/task/${taskId}`);
      if (data.success) setComments(data.comments || []);
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !task) return;

    setForm({
      title: task.title || '',
      description: task.description || '',
      status: task.status || 'todo',
      priority: task.priority || 'medium',
      dueDate: formatDateInputValue(task.dueDate),
      estimatedHours: task.estimatedHours || 0,
      assignees: (task.assignees || []).map((a) => a._id || a),
      labels: task.labels || [],
      tags: (task.tags || []).join(', '),
    });
    setAttachments(task.attachments || []);
    setReplyingTo(null);
    setCommentText('');
    setTypingUser(null);

    api
      .get('/users')
      .then(({ data }) => setUsers(data.users || []))
      .catch(() => {});

    loadComments(task._id);
  }, [isOpen, task, loadComments]);

  // Socket.io live comments & typing
  useEffect(() => {
    if (!socket || !isOpen || !task?._id) return undefined;

    socket.emit('task:join', task._id);

    const onNewComment = (incoming) => {
      if (String(incoming.task) !== String(task._id)) return;
      loadComments(task._id);
    };
    const onDeletedComment = (payload) => {
      if (String(payload.taskId) !== String(task._id)) return;
      loadComments(task._id);
    };
    const onTyping = (payload) => {
      if (String(payload.taskId) !== String(task._id)) return;
      if (payload.userId === user?._id) return;
      setTypingUser(payload.isTyping ? payload.name : null);
    };

    socket.on('comment:new', onNewComment);
    socket.on('comment:updated', onNewComment);
    socket.on('comment:deleted', onDeletedComment);
    socket.on('comment:typing', onTyping);

    return () => {
      socket.emit('task:leave', task._id);
      socket.off('comment:new', onNewComment);
      socket.off('comment:updated', onNewComment);
      socket.off('comment:deleted', onDeletedComment);
      socket.off('comment:typing', onTyping);
    };
  }, [socket, isOpen, task?._id, user?._id, loadComments]);

  if (!task || !form) return null;

  const toggleAssignee = (uid) => {
    setForm((prev) => ({
      ...prev,
      assignees: prev.assignees.includes(uid)
        ? prev.assignees.filter((id) => id !== uid)
        : [...prev.assignees, uid],
    }));
  };

  const toggleLabel = (preset) => {
    setForm((prev) => {
      const exists = prev.labels.some((l) => l.name === preset.name);
      return {
        ...prev,
        labels: exists
          ? prev.labels.filter((l) => l.name !== preset.name)
          : [...prev.labels, preset],
      };
    });
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast.error('Task title is required.');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put(`/tasks/${task._id}`, {
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        dueDate: form.dueDate || null,
        estimatedHours: Number(form.estimatedHours) || 0,
        assignees: form.assignees,
        labels: form.labels,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      });
      toast.success('Task saved!');
      onUpdated?.(data.task);
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to update task.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTask = async () => {
    setDeleting(true);
    try {
      await api.delete(`/tasks/${task._id}`);
      toast.success('Task deleted.');
      setConfirmDelete(false);
      onDeleted?.(task._id);
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete task.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleUploadAttachment = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post(`/tasks/${task._id}/attachments`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAttachments(data.task.attachments || []);
      onUpdated?.(data.task);
      toast.success('Attachment uploaded!');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to upload file.'));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAttachment = async (attachmentId) => {
    try {
      const { data } = await api.delete(`/tasks/${task._id}/attachments/${attachmentId}`);
      setAttachments(data.task.attachments || []);
      onUpdated?.(data.task);
      toast.success('Attachment removed.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to remove attachment.'));
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      await api.post(`/comments/task/${task._id}`, {
        content: commentText.trim(),
        parentComment: replyingTo?._id || null,
      });
      setCommentText('');
      setReplyingTo(null);
      if (socket) socket.emit('comment:typing', { taskId: task._id, isTyping: false });
      await loadComments(task._id);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to post comment.'));
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await api.delete(`/comments/${commentId}`);
      await loadComments(task._id);
      toast.success('Comment deleted.');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete comment.'));
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        size="xl"
        title={`${task.taskKey || 'TASK'} — Task Details`}
        subtitle={task.project?.name ? `Project: ${task.project.name}` : undefined}
        footer={
          <div className="w-full flex items-center justify-between gap-2">
            <Button
              variant="danger"
              size="sm"
              leftIcon={Trash2}
              onClick={() => setConfirmDelete(true)}
            >
              Delete Task
            </Button>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={onClose} disabled={saving}>
                Close
              </Button>
              <Button leftIcon={Save} onClick={handleSave} loading={saving}>
                Save Changes
              </Button>
            </div>
          </div>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Left column: editable details & attachments */}
          <div className="lg:col-span-3 space-y-4">
            <Input
              label="Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />

            <Textarea
              label="Description"
              rows={4}
              placeholder="Add detailed requirements or notes..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Select
                label="Status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                options={KANBAN_COLUMNS.map((c) => ({ value: c.id, label: c.title }))}
              />
              <Select
                label="Priority"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                options={PRIORITY_OPTIONS}
              />
              <Input
                label="Due Date"
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
              <Input
                label="Est. Hours"
                type="number"
                min="0"
                step="0.5"
                value={form.estimatedHours}
                onChange={(e) => setForm({ ...form, estimatedHours: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Labels
              </label>
              <div className="flex flex-wrap gap-1.5">
                {LABEL_PRESETS.map((preset) => {
                  const active = form.labels.some((l) => l.name === preset.name);
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => toggleLabel(preset)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all border"
                      style={{
                        backgroundColor: active ? `${preset.color}30` : 'transparent',
                        borderColor: active ? preset.color : 'rgba(148,163,184,0.22)',
                        color: active ? preset.color : '#94a3b8',
                      }}
                    >
                      {preset.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <Input
              label="Tags (comma-separated)"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="sprint-3, api, urgent"
            />

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Assignees
              </label>
              <div className="flex flex-wrap gap-2">
                {users.map((u) => {
                  const selected = form.assignees.includes(u._id);
                  return (
                    <button
                      key={u._id}
                      type="button"
                      onClick={() => toggleAssignee(u._id)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-medium border transition-all ${
                        selected
                          ? 'bg-violet-600/25 border-violet-500/60 text-white'
                          : 'bg-white/5 border-white/10 text-slate-500 dark:text-slate-300'
                      }`}
                    >
                      <Avatar user={u} size="xs" />
                      <span>{u.name.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Attachments */}
            <div className="pt-2 border-t border-slate-200/50 dark:border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5" /> Attachments ({attachments.length})
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleUploadAttachment}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  loading={uploading}
                  leftIcon={Paperclip}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Attach File
                </Button>
              </div>
              {attachments.length > 0 && (
                <div className="space-y-2">
                  {attachments.map((att) => (
                    <div
                      key={att._id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-200/40 dark:bg-white/[0.04] border border-white/10"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {att.originalName}
                        </p>
                        <p className="text-[10px] text-slate-400">{formatFileSize(att.size)}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <a
                          href={resolveAssetUrl(att.url)}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10"
                          title="Download"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                        <button
                          onClick={() => handleRemoveAttachment(att._id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                          title="Remove"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right column: real-time comments & replies */}
          <div className="lg:col-span-2 flex flex-col border-t lg:border-t-0 lg:border-l border-slate-200/60 dark:border-white/10 pt-4 lg:pt-0 lg:pl-5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-3">
              <MessageSquare className="w-3.5 h-3.5 text-violet-400" />
              Discussion ({comments.reduce((acc, c) => acc + 1 + (c.replies?.length || 0), 0)})
            </h4>

            <div className="flex-1 space-y-2.5 max-h-[340px] overflow-y-auto pr-1 mb-3">
              {comments.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  No comments yet. Start the conversation!
                </p>
              ) : (
                comments.map((comment) => (
                  <CommentItem
                    key={comment._id}
                    comment={comment}
                    onReply={(c) => setReplyingTo(c)}
                    onDelete={handleDeleteComment}
                    currentUserId={user?._id}
                    isAdmin={isAdmin}
                  />
                ))
              )}
            </div>

            {typingUser && (
              <p className="text-[11px] text-cyan-400 mb-1.5 italic">
                {typingUser} is typing...
              </p>
            )}

            {replyingTo && (
              <div className="flex items-center justify-between gap-2 px-3 py-1.5 mb-2 rounded-lg bg-violet-500/15 border border-violet-500/30 text-xs text-violet-200">
                <span className="flex items-center gap-1.5 truncate">
                  <CornerDownRight className="w-3.5 h-3.5 shrink-0" />
                  Replying to <strong>{replyingTo.author?.name}</strong>
                </span>
                <button onClick={() => setReplyingTo(null)} className="hover:text-white">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <form onSubmit={handlePostComment} className="flex items-center gap-2">
              <input
                value={commentText}
                onChange={(e) => {
                  setCommentText(e.target.value);
                  if (socket) {
                    socket.emit('comment:typing', {
                      taskId: task._id,
                      isTyping: e.target.value.length > 0,
                    });
                  }
                }}
                placeholder={replyingTo ? 'Write a reply...' : 'Write a comment...'}
                className="input-field py-2 text-xs flex-1"
              />
              <Button
                type="submit"
                size="icon"
                loading={postingComment}
                disabled={!commentText.trim()}
                title="Send comment"
              >
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDeleteTask}
        loading={deleting}
        title="Delete Task"
        message={`Are you sure you want to permanently delete "${task.title}" (${task.taskKey}) and all of its comments?`}
      />
    </>
  );
};

export default TaskModal;

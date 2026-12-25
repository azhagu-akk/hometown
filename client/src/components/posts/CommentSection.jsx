import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { CornerDownRight, Send, Trash2 } from 'lucide-react';
import api from '../../services/api.js';
import { Avatar, ConfirmModal, Spinner, Tooltip } from '../common/UI.jsx';
import { formatRelativeTime, getErrorMessage } from '../../utils/formatters.js';

export default function CommentSection({ postId, onCountChange }) {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const queryClient = useQueryClient();
  const [content, setContent] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['comments', postId],
    queryFn: async () => (await api.get(`/posts/${postId}/comments`)).data.data,
  });

  const addMutation = useMutation({
    mutationFn: async (payload) => (await api.post(`/posts/${postId}/comments`, payload)).data.data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', postId] });
      setContent('');
      setReplyText('');
      setReplyingTo(null);
      if (onCountChange) onCountChange(1);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: async (commentId) => api.delete(`/comments/${commentId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', postId] });
      setDeleteTarget(null);
      if (onCountChange) onCountChange(-1);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleAdd = (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    addMutation.mutate({ content: content.trim() });
  };

  const handleReply = (parentId) => {
    if (!replyText.trim()) return;
    addMutation.mutate({ content: replyText.trim(), parentComment: parentId });
  };

  return (
    <div className="pt-3 border-t border-border space-y-4">
      {isAuthenticated && (
        <form onSubmit={handleAdd} className="flex items-start gap-2.5">
          <Avatar src={user?.profileImage?.url} name={user?.fullName} size="sm" />
          <div className="flex-1 flex gap-2">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write a thoughtful comment..."
              className="input-field !py-2 !text-sm"
            />
            <Tooltip content="Post comment">
              <button
                type="submit"
                disabled={!content.trim() || addMutation.isPending}
                className="btn-primary !px-3.5 !py-2"
                aria-label="Send comment"
              >
                <Send className="h-4 w-4" />
              </button>
            </Tooltip>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="flex justify-center py-3">
          <Spinner size="sm" />
        </div>
      ) : data?.length === 0 ? (
        <p className="text-xs text-fg-muted text-center py-2">No comments yet. Start the conversation!</p>
      ) : (
        <div className="space-y-3">
          {data?.map((comment) => (
            <div key={comment._id} className="space-y-2">
              <div className="flex items-start gap-2.5">
                <Avatar src={comment.author?.profileImage?.url} name={comment.author?.fullName} size="xs" />
                <div className="flex-1 rounded-xl bg-surface-muted px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-fg">{comment.author?.fullName}</span>
                    <span className="text-[11px] text-fg-muted">{formatRelativeTime(comment.createdAt)}</span>
                  </div>
                  <p className="text-sm text-fg mt-0.5 whitespace-pre-wrap">{comment.content}</p>
                  <div className="flex items-center gap-3 mt-1.5 text-[11px] text-fg-muted">
                    {isAuthenticated && (
                      <Tooltip content="Reply to comment">
                        <button
                          type="button"
                          onClick={() => setReplyingTo(replyingTo === comment._id ? null : comment._id)}
                          className="hover:text-emerald-700 dark:hover:text-emerald-400 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CornerDownRight className="h-3 w-3" /> Reply
                        </button>
                      </Tooltip>
                    )}
                    {user && (String(user._id) === String(comment.author?._id) || user.role === 'SUPER_ADMIN') && (
                      <Tooltip content="Delete comment">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(comment._id)}
                          className="hover:text-red-600 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </Tooltip>
                    )}
                  </div>
                </div>
              </div>

              {comment.replies?.map((reply) => (
                <div key={reply._id} className="flex items-start gap-2 pl-9">
                  <Avatar src={reply.author?.profileImage?.url} name={reply.author?.fullName} size="xs" />
                  <div className="flex-1 rounded-xl bg-surface-muted/70 px-3 py-2 border border-border/60">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-fg">{reply.author?.fullName}</span>
                      <span className="text-[11px] text-fg-muted">{formatRelativeTime(reply.createdAt)}</span>
                    </div>
                    <p className="text-sm text-fg mt-0.5">{reply.content}</p>
                  </div>
                </div>
              ))}

              {replyingTo === comment._id && (
                <div className="pl-9 flex items-center gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Reply to ${comment.author?.fullName}...`}
                    className="input-field !py-1.5 !text-xs"
                  />
                  <Tooltip content="Send reply">
                    <button
                      type="button"
                      onClick={() => handleReply(comment._id)}
                      className="btn-primary !py-1.5 !px-3 !text-xs"
                    >
                      <Send className="h-3 w-3" /> Reply
                    </button>
                  </Tooltip>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
        loading={deleteMutation.isPending}
        danger
        icon={Trash2}
        title="Delete this comment?"
        description="This will remove the comment from the discussion thread."
        confirmLabel="Delete Comment"
      />
    </div>
  );
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Bookmark,
  Flag,
  Heart,
  MessageCircle,
  Pin,
  Share2,
  Trash2,
} from 'lucide-react';
import api from '../../services/api.js';
import { Avatar, Badge, ConfirmModal, Tooltip } from '../common/UI.jsx';
import { CategoryBadge } from '../common/CategoryUI.jsx';
import CommentSection from './CommentSection.jsx';
import ReportModal from '../modals/ReportModal.jsx';
import { cn, formatRelativeTime, getErrorMessage } from '../../utils/formatters.js';

const TYPE_VARIANT = {
  ANNOUNCEMENT: 'orange',
  LOCAL_NEWS: 'blue',
  CULTURAL: 'amber',
  INITIATIVE: 'emerald',
  EVENT_UPDATE: 'orange',
  QUESTION: 'blue',
  DISCUSSION: 'neutral',
  GENERAL: 'neutral',
};

export default function PostCard({ post, onDeleted, onUpdated, defaultOpenComments = false }) {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const [liked, setLiked] = useState(Boolean(post.isLiked));
  const [likeCount, setLikeCount] = useState(post.likeCount || 0);
  const [saved, setSaved] = useState(Boolean(post.isSaved));
  const [commentCount, setCommentCount] = useState(post.commentCount || 0);
  const [shareCount, setShareCount] = useState(post.shareCount || 0);
  const [isPinned, setIsPinned] = useState(Boolean(post.isPinned));
  const [showComments, setShowComments] = useState(defaultOpenComments);
  const [reportOpen, setReportOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const requireAuth = () => {
    if (!isAuthenticated) {
      toast.error('Please log in to interact with posts');
      navigate('/login');
      return false;
    }
    return true;
  };

  const handleLike = async () => {
    if (!requireAuth()) return;
    try {
      const res = await api.post(`/posts/${post._id}/like`);
      setLiked(res.data.data.liked);
      setLikeCount(res.data.data.likeCount);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleSave = async () => {
    if (!requireAuth()) return;
    try {
      const res = await api.post(`/posts/${post._id}/save`);
      setSaved(res.data.data.saved);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleShare = async () => {
    if (!requireAuth()) return;
    try {
      await api.post(`/posts/${post._id}/share`, { note: '' });
      setShareCount((c) => c + 1);
      toast.success('Post shared to community feed!');
      if (onUpdated) onUpdated();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handlePin = async () => {
    try {
      const res = await api.patch(`/posts/${post._id}/pin`);
      setIsPinned(res.data.data.isPinned);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/posts/${post._id}`);
      toast.success('Post deleted');
      setDeleteOpen(false);
      if (onDeleted) onDeleted(post._id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const isAuthor = user && String(user._id) === String(post.author?._id);
  const isPrivileged = user && ['SUPER_ADMIN', 'COMMUNITY_ADMIN', 'MODERATOR'].includes(user.role);

  return (
    <article className="card-base p-4 sm:p-5 space-y-4 min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar src={post.author?.profileImage?.url} name={post.author?.fullName} />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm text-fg truncate">{post.author?.fullName || 'Member'}</span>
              {post.author?.hometown && (
                <span className="text-xs text-fg-muted">from {post.author.hometown}</span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-fg-muted flex-wrap">
              {post.community?.slug && (
                <Link
                  to={`/communities/${post.community.slug}`}
                  className="font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  {post.community.name}
                </Link>
              )}
              <span>•</span>
              <span>{formatRelativeTime(post.createdAt)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
          {isPinned && (
            <Badge variant="orange">
              <Pin className="h-3 w-3" /> Pinned
            </Badge>
          )}
          <Badge variant={TYPE_VARIANT[post.postType] || 'neutral'}>
            {String(post.postType || 'GENERAL').replace('_', ' ')}
          </Badge>
        </div>
      </div>

      <div className="space-y-2 min-w-0">
        {post.title && (
          <h3 className="font-display font-semibold text-base sm:text-lg text-fg leading-snug break-words">{post.title}</h3>
        )}
        <p className="text-sm text-fg leading-relaxed whitespace-pre-wrap break-words">{post.content}</p>
      </div>

      {post.images?.length > 0 && (
        <div
          className={cn(
            'grid gap-2 overflow-hidden rounded-xl',
            post.images.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
          )}
        >
          {post.images.map((img, i) => (
            <img
              key={img.publicId || i}
              src={img.url}
              alt={img.alt || 'Post media'}
              className="w-full max-h-96 object-cover rounded-xl border border-border"
            />
          ))}
        </div>
      )}

      {post.sharedFrom && (
        <div className="rounded-xl border border-border bg-surface-muted/60 p-3.5 space-y-1">
          <p className="text-xs text-fg-muted">
            Shared from <span className="font-semibold text-fg">{post.sharedFrom.author?.fullName}</span>
            {post.sharedFrom.community?.name ? ` in ${post.sharedFrom.community.name}` : ''}
          </p>
          {post.sharedFrom.title && <p className="font-semibold text-sm text-fg">{post.sharedFrom.title}</p>}
          <p className="text-xs text-fg-muted line-clamp-3">{post.sharedFrom.content}</p>
        </div>
      )}

      {(post.category || post.tags?.length > 0) && (
        <div className="flex items-center gap-1.5 flex-wrap">
          {post.category && <CategoryBadge name={post.category} />}
          {post.tags?.slice(0, 5).map((tag) => (
            <Tooltip key={tag} content={`Search posts tagged #${tag}`}>
              <Link
                to={`/search?q=${encodeURIComponent(tag)}`}
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                #{tag}
              </Link>
            </Tooltip>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-border gap-2 flex-wrap">
        <div className="flex items-center gap-1 sm:gap-2">
          <Tooltip content={liked ? 'Unlike post' : 'Like post'}>
            <button
              type="button"
              onClick={handleLike}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                liked
                  ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400'
                  : 'text-fg-muted hover:bg-surface-muted hover:text-fg'
              )}
            >
              <Heart className={cn('h-4 w-4', liked && 'fill-current')} />
              <span>{likeCount}</span>
            </button>
          </Tooltip>

          <Tooltip content={showComments ? 'Hide comments' : 'View & add comments'}>
            <button
              type="button"
              onClick={() => setShowComments((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-fg-muted hover:bg-surface-muted hover:text-fg transition-colors cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{commentCount}</span>
            </button>
          </Tooltip>

          <Tooltip content="Share post to feed">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-fg-muted hover:bg-surface-muted hover:text-fg transition-colors cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
              <span>{shareCount}</span>
            </button>
          </Tooltip>
        </div>

        <div className="flex items-center gap-1">
          <Tooltip content={saved ? 'Remove bookmark' : 'Save post'}>
            <button
              type="button"
              onClick={handleSave}
              className={cn(
                'inline-flex items-center justify-center rounded-lg p-1.5 transition-colors cursor-pointer',
                saved
                  ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-400'
                  : 'text-fg-muted hover:bg-surface-muted hover:text-fg'
              )}
            >
              <Bookmark className={cn('h-4 w-4', saved && 'fill-current')} />
            </button>
          </Tooltip>

          {isPrivileged && (
            <Tooltip content={isPinned ? 'Unpin post' : 'Pin post'}>
              <button
                type="button"
                onClick={handlePin}
                className="inline-flex items-center justify-center rounded-lg p-1.5 text-fg-muted hover:bg-surface-muted hover:text-orange-600 cursor-pointer"
              >
                <Pin className="h-4 w-4" />
              </button>
            </Tooltip>
          )}

          {isAuthenticated && !isAuthor && (
            <Tooltip content="Report post">
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="inline-flex items-center justify-center rounded-lg p-1.5 text-fg-muted hover:bg-surface-muted hover:text-orange-600 cursor-pointer"
              >
                <Flag className="h-4 w-4" />
              </button>
            </Tooltip>
          )}

          {(isAuthor || isPrivileged) && (
            <Tooltip content="Delete post">
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="inline-flex items-center justify-center rounded-lg p-1.5 text-fg-muted hover:bg-red-50 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      {showComments && (
        <CommentSection
          postId={post._id}
          onCountChange={(delta) => setCommentCount((c) => Math.max(0, c + delta))}
        />
      )}

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        entityType="POST"
        entityId={post._id}
        communityId={post.community?._id}
      />

      <ConfirmModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        loading={deleting}
        danger
        icon={Trash2}
        title="Delete this post?"
        description="This will remove the post from the community feed."
        confirmLabel="Delete Post"
      />
    </article>
  );
}

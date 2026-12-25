import { useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  CalendarClock,
  HandHeart,
  Hash,
  HelpCircle,
  ImagePlus,
  Megaphone,
  MessageSquare,
  MessagesSquare,
  Newspaper,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import api from '../../services/api.js';
import { useCategories } from '../../hooks/useCategories.js';
import { Avatar, Spinner, Tooltip } from '../common/UI.jsx';
import { CustomSelect } from '../common/Controls.jsx';
import { cn, getErrorMessage } from '../../utils/formatters.js';

const POST_TYPE_CONFIG = {
  GENERAL: {
    label: 'General Post',
    hint: 'Everyday updates & community stories',
    icon: MessageSquare,
    titlePlaceholder: 'Headline or topic (optional)',
    contentPlaceholder: 'Share a hometown update, memory, or everyday note...',
    bannerClass: 'bg-surface-muted/70 text-fg-muted border-border',
    note: '',
  },
  ANNOUNCEMENT: {
    label: 'Announcement',
    hint: 'Alerts members & pins important news',
    icon: Megaphone,
    titlePlaceholder: 'Announcement headline (recommended)',
    contentPlaceholder: 'Write an important announcement for all community members...',
    bannerClass: 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/50',
    note: 'Announcements notify community members and are pinned for admins.',
    privilegedOnly: true,
  },
  QUESTION: {
    label: 'Question',
    hint: 'Ask neighbors for help or advice',
    icon: HelpCircle,
    titlePlaceholder: 'Your question (e.g. Best filter coffee near...)',
    contentPlaceholder: 'Add any context or details so neighbors can give helpful answers...',
    bannerClass: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/50',
    note: 'Ask a clear question to get quick answers from locals.',
  },
  DISCUSSION: {
    label: 'Discussion',
    hint: 'Start an open community conversation',
    icon: MessagesSquare,
    titlePlaceholder: 'Discussion topic',
    contentPlaceholder: 'Share your perspective and invite neighbors to share their views...',
    bannerClass: 'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/50',
    note: 'Open-ended topic encouraging respectful debate and ideas.',
  },
  LOCAL_NEWS: {
    label: 'Local News',
    hint: 'Verified town or village news updates',
    icon: Newspaper,
    titlePlaceholder: 'News headline',
    contentPlaceholder: 'Share what happened, where, when, and any verified source...',
    bannerClass: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/50',
    note: 'Please verify local news details before posting.',
  },
  CULTURAL: {
    label: 'Cultural Post',
    hint: 'Festivals, traditions, food & heritage',
    icon: Sparkles,
    titlePlaceholder: 'Festival, tradition, or heritage title',
    contentPlaceholder: 'Share cultural stories, vintage photos, recipes, or memories...',
    bannerClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50',
    note: 'Celebrate hometown traditions, food, arts, and family heritage.',
  },
  EVENT_UPDATE: {
    label: 'Event Update',
    hint: 'Reminders, timings, or venue changes',
    icon: CalendarClock,
    titlePlaceholder: 'Event update title',
    contentPlaceholder: 'Include event name, updated timings, venue notes, or highlights...',
    bannerClass: 'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/50',
    note: 'Keep attendees informed about schedule changes or recaps.',
  },
  INITIATIVE: {
    label: 'Community Initiative',
    hint: 'Volunteer drives, charity & projects',
    icon: HandHeart,
    titlePlaceholder: 'Initiative or project title',
    contentPlaceholder: 'Describe the goal, who it helps, and how members can participate...',
    bannerClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50',
    note: 'Rally residents and diaspora families around a shared cause.',
  },
};

export default function PostComposer({ communities = [], defaultCommunityId = '', onCreated }) {
  const { user } = useSelector((state) => state.auth);
  const { postCategories } = useCategories();
  const [communityId, setCommunityId] = useState(defaultCommunityId || communities[0]?._id || '');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [postType, setPostType] = useState('GENERAL');
  const [category, setCategory] = useState('General');
  const [tags, setTags] = useState('');
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const isPrivileged = ['SUPER_ADMIN', 'COMMUNITY_ADMIN', 'MODERATOR'].includes(user?.role);

  const typeOptions = Object.entries(POST_TYPE_CONFIG)
    .filter(([, cfg]) => !cfg.privilegedOnly || isPrivileged)
    .map(([value, cfg]) => ({
      value,
      label: cfg.label,
      hint: cfg.hint,
    }));

  const activeConfig = POST_TYPE_CONFIG[postType] || POST_TYPE_CONFIG.GENERAL;
  const ActiveIcon = activeConfig.icon;
  const selectedComm = communityId || defaultCommunityId || communities[0]?._id || '';

  const handleFileChange = (e) => {
    const incoming = Array.from(e.target.files || []).slice(0, 5);
    setFiles(incoming);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedComm) {
      toast.error('Please select a community first');
      return;
    }
    if (!content.trim()) {
      toast.error('Please write something to share');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('community', selectedComm);
      formData.append('title', title.trim());
      formData.append('content', content.trim());
      formData.append('postType', postType);
      formData.append('category', category || postCategories[0] || 'General');
      if (tags.trim()) formData.append('tags', tags.trim());
      files.forEach((f) => formData.append('images', f));

      const res = await api.post('/posts', formData);
      toast.success(`${activeConfig.label} published!`);
      setTitle('');
      setContent('');
      setTags('');
      setFiles([]);
      setPostType('GENERAL');
      if (onCreated) onCreated(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card-base p-4 sm:p-5 space-y-3 relative z-20">
      <div className="flex items-start gap-3">
        <Avatar src={user?.profileImage?.url} name={user?.fullName} />
        <div className="flex-1 space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {!defaultCommunityId && communities.length > 0 ? (
              <div className="w-full sm:max-w-xs">
                <CustomSelect
                  size="sm"
                  value={selectedComm}
                  onChange={setCommunityId}
                  options={communities.map((c) => ({ value: c._id, label: `Post in: ${c.name}` }))}
                  searchable={communities.length > 6}
                />
              </div>
            ) : (
              <span />
            )}
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                activeConfig.bannerClass
              )}
            >
              <ActiveIcon className="h-3 w-3 shrink-0" />
              {activeConfig.label}
            </span>
          </div>

          {activeConfig.note && (
            <div
              className={cn(
                'rounded-xl border px-3 py-2 text-xs flex items-center gap-2 transition-colors',
                activeConfig.bannerClass
              )}
            >
              <ActiveIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{activeConfig.note}</span>
            </div>
          )}

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={activeConfig.titlePlaceholder}
            className="input-field !py-2 !text-sm font-medium"
          />
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={activeConfig.contentPlaceholder}
            className="input-field resize-none !text-sm"
            required
          />
          <div className="relative">
            <Hash className="h-3.5 w-3.5 text-fg-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Hashtags (comma separated, e.g. pongal, library, volunteers)"
              className="input-field !pl-8 !py-1.5 !text-xs"
            />
          </div>
        </div>
      </div>

      {files.length > 0 && (
        <div className="flex flex-wrap gap-2 pl-0 sm:pl-13">
          {files.map((file, idx) => (
            <div key={idx} className="relative rounded-lg overflow-hidden border border-border h-16 w-16">
              <img src={URL.createObjectURL(file)} alt="" className="h-full w-full object-cover" />
              <Tooltip content="Remove photo" className="!absolute top-0.5 right-0.5">
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                  className="rounded-full bg-black/70 p-0.5 text-white cursor-pointer"
                  aria-label="Remove photo"
                >
                  <X className="h-3 w-3" />
                </button>
              </Tooltip>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="flex-1 min-w-[140px] sm:flex-none sm:w-44">
            <CustomSelect size="sm" value={postType} onChange={setPostType} options={typeOptions} />
          </div>

          <div className="flex-1 min-w-[140px] sm:flex-none sm:w-40">
            <CustomSelect size="sm" value={category} onChange={setCategory} options={postCategories} searchable />
          </div>

          <Tooltip content="Attach up to 5 images">
            <label className="inline-flex items-center gap-1.5 rounded-xl border border-border px-2.5 py-1.5 text-xs font-medium text-fg-muted hover:text-fg hover:bg-surface-muted cursor-pointer shrink-0">
              <ImagePlus className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <span>Photos</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={handleFileChange} className="hidden" />
            </label>
          </Tooltip>
        </div>

        <Tooltip content={`Publish ${activeConfig.label.toLowerCase()} to selected community`} className="w-full sm:w-auto">
          <button type="submit" disabled={submitting} className="btn-primary !py-2 !px-4 !text-xs w-full sm:w-auto">
            {submitting ? <Spinner size="sm" className="text-white" /> : <Send className="h-3.5 w-3.5" />}
            Publish
          </button>
        </Tooltip>
      </div>
    </form>
  );
}

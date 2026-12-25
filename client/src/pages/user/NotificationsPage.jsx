import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Bell, Check, CheckCheck, Filter, Trash2 } from 'lucide-react';
import api from '../../services/api.js';
import { setUnreadCount } from '../../store/slices/notificationSlice.js';
import { Badge, ConfirmModal, EmptyState, Pagination, Spinner, Tooltip } from '../../components/common/UI.jsx';
import { CustomSelect } from '../../components/common/Controls.jsx';
import { formatRelativeTime } from '../../utils/formatters.js';

const formatTypeLabel = (type = '') =>
  type
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

export default function NotificationsPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [typeFilter, setTypeFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', page, unreadOnly, typeFilter],
    queryFn: async () => {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '50',
        unreadOnly: String(unreadOnly),
      });
      if (typeFilter) qs.set('type', typeFilter);
      const res = await api.get(`/notifications?${qs.toString()}`);
      dispatch(setUnreadCount(res.data.meta?.unreadCount || 0));
      return res.data;
    },
  });

  const allowedTypes = data?.meta?.allowedTypes || [];

  const markRead = async (id) => {
    const res = await api.patch(`/notifications/${id}/read`);
    dispatch(setUnreadCount(res.data.data.unreadCount));
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    dispatch(setUnreadCount(0));
    toast.success('All notifications marked as read');
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.delete(`/notifications/${deleteTarget}`);
      dispatch(setUnreadCount(res.data.data.unreadCount));
      setDeleteTarget(null);
      toast.success('Notification deleted');
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-display text-2xl font-bold text-fg">Notifications</h1>
            {user?.role && <Badge variant="emerald">{user.role.replace('_', ' ')}</Badge>}
          </div>
          <p className="text-sm text-fg-muted">Real-time updates scoped to your role and communities.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          {allowedTypes.length > 0 && (
            <div className="w-full sm:w-48">
              <CustomSelect
                size="sm"
                align="right"
                value={typeFilter}
                onChange={(val) => {
                  setTypeFilter(val);
                  setPage(1);
                }}
                options={[
                  { value: '', label: 'All Allowed Types' },
                  ...allowedTypes.map((t) => ({ value: t, label: formatTypeLabel(t) })),
                ]}
                searchable
              />
            </div>
          )}
          <Tooltip content="Toggle unread notifications filter">
            <button
              type="button"
              onClick={() => { setUnreadOnly((v) => !v); setPage(1); }}
              className={`btn-secondary !text-xs !py-1.5 ${unreadOnly ? '!border-emerald-600 !text-emerald-700' : ''}`}
            >
              <Filter className="h-3.5 w-3.5" /> {unreadOnly ? 'Showing Unread' : 'Unread Only'}
            </button>
          </Tooltip>
          <Tooltip content="Mark every notification as read">
            <button type="button" onClick={markAllRead} className="btn-primary !text-xs !py-1.5">
              <CheckCheck className="h-4 w-4" /> Mark all read
            </button>
          </Tooltip>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : data?.data?.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" description="You are completely caught up!" />
      ) : (
        <div className="card-base divide-y divide-border overflow-hidden">
          {data.data.map((n) => (
            <div
              key={n._id}
              className={`p-4 flex items-start justify-between gap-4 transition-colors ${
                !n.isRead ? 'bg-emerald-50/60 dark:bg-emerald-950/30' : ''
              }`}
            >
              <Link to={n.link || '/notifications'} onClick={() => !n.isRead && markRead(n._id)} className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-fg">{n.title}</p>
                <p className="text-xs text-fg-muted mt-0.5">{n.message}</p>
                <p className="text-[11px] text-fg-muted mt-1">{formatRelativeTime(n.createdAt)}</p>
              </Link>
              <div className="flex items-center gap-1 shrink-0">
                {!n.isRead && (
                  <Tooltip content="Mark as read" position="left">
                    <button
                      type="button"
                      onClick={() => markRead(n._id)}
                      className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  </Tooltip>
                )}
                <Tooltip content="Delete notification" position="left">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(n._id)}
                    className="p-1.5 rounded-lg text-fg-muted hover:text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </Tooltip>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination meta={data?.meta} onPageChange={setPage} />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={remove}
        loading={deleting}
        danger
        icon={Trash2}
        title="Delete this notification?"
        description="This notification will be permanently removed from your inbox."
        confirmLabel="Delete"
      />
    </div>
  );
}

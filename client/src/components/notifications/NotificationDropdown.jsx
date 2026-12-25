import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, CheckCheck } from 'lucide-react';
import api from '../../services/api.js';
import { setUnreadCount } from '../../store/slices/notificationSlice.js';
import { Tooltip } from '../common/UI.jsx';
import { cn, formatRelativeTime } from '../../utils/formatters.js';

export default function NotificationDropdown({ placement = 'down', buttonClassName = '' }) {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { unreadCount } = useSelector((state) => state.notifications);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const loadItems = async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications?limit=8');
      setItems(res.data.data || []);
      dispatch(setUnreadCount(res.data.meta?.unreadCount || 0));
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) loadItems();
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    dispatch(setUnreadCount(0));
  };

  const isUp = placement === 'up';

  return (
    <div ref={ref} className="relative">
      <Tooltip content={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'} position={isUp ? 'left' : 'bottom'}>
        <button
          type="button"
          onClick={toggle}
          aria-label="Notifications"
          aria-expanded={open}
          className={cn(
            'relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-fg-muted hover:text-fg hover:bg-surface-muted transition-all cursor-pointer shadow-sm',
            buttonClassName
          )}
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white ring-2 ring-surface">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </Tooltip>

      {open && (
        <div
          className={cn(
            'card-base absolute right-0 w-80 max-w-[calc(100vw-2rem)] overflow-hidden shadow-2xl z-50',
            isUp ? 'bottom-full mb-3' : 'top-full mt-2'
          )}
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-border gap-2">
            <div>
              <span className="text-sm font-semibold text-fg block leading-tight">Notifications</span>
              {user?.role && (
                <span className="text-[10px] font-medium uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  {user.role.replace('_', ' ')} Feed
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <Tooltip content="Mark all as read" position="left">
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Mark all
                </button>
              </Tooltip>
            )}
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-border">
            {loading ? (
              <p className="p-4 text-center text-xs text-fg-muted">Loading...</p>
            ) : items.length === 0 ? (
              <p className="p-6 text-center text-xs text-fg-muted">You are all caught up!</p>
            ) : (
              items.map((n) => (
                <Link
                  key={n._id}
                  to={n.link || '/notifications'}
                  onClick={() => setOpen(false)}
                  className={`block px-4 py-3 hover:bg-surface-muted transition-colors ${!n.isRead ? 'bg-emerald-50/60 dark:bg-emerald-950/30' : ''}`}
                >
                  <p className="text-xs font-semibold text-fg">{n.title}</p>
                  <p className="text-xs text-fg-muted line-clamp-2 mt-0.5">{n.message}</p>
                  <p className="text-[10px] text-fg-muted mt-1">{formatRelativeTime(n.createdAt)}</p>
                </Link>
              ))
            )}
          </div>
          <Link
            to="/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-border py-2.5 text-center text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-surface-muted"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}

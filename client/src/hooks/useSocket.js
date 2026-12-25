import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { connectSocket, disconnectSocket } from '../services/socket.js';
import { pushNotification, setUnreadCount } from '../store/slices/notificationSlice.js';

export function useSocket() {
  const dispatch = useDispatch();
  const { user, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      disconnectSocket();
      return undefined;
    }

    const socket = connectSocket();

    const onNewNotification = (notification) => {
      dispatch(pushNotification(notification));
      toast(notification.title || 'New notification', {
        icon: '🔔',
      });
    };

    const onUnreadCount = ({ count }) => {
      dispatch(setUnreadCount(count));
    };

    socket.on('notification:new', onNewNotification);
    socket.on('notification:unreadCount', onUnreadCount);

    return () => {
      socket.off('notification:new', onNewNotification);
      socket.off('notification:unreadCount', onUnreadCount);
    };
  }, [isAuthenticated, user, dispatch]);
}

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCurrentUser } from './store/slices/authSlice.js';
import { setUnreadCount } from './store/slices/notificationSlice.js';
import { useTheme } from './hooks/useTheme.js';
import { useSocket } from './hooks/useSocket.js';
import api from './services/api.js';
import AppRoutes from './routes/AppRoutes.jsx';
import FloatingActions from './components/common/FloatingActions.jsx';

export default function App() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  useTheme();
  useSocket();

  useEffect(() => {
    dispatch(fetchCurrentUser());
  }, [dispatch]);

  useEffect(() => {
    if (user) {
      api
        .get('/notifications/unread-count')
        .then((res) => dispatch(setUnreadCount(res.data?.data?.count || 0)))
        .catch(() => {});
    }
  }, [user, dispatch]);

  return (
    <>
      <AppRoutes />
      <FloatingActions />
    </>
  );
}

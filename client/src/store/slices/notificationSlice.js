import { createSlice } from '@reduxjs/toolkit';

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: {
    unreadCount: 0,
    latestItems: [],
  },
  reducers: {
    setUnreadCount(state, action) {
      state.unreadCount = Math.max(0, action.payload || 0);
    },
    pushNotification(state, action) {
      state.latestItems = [action.payload, ...state.latestItems.filter((n) => n._id !== action.payload._id)].slice(0, 10);
    },
    setLatestNotifications(state, action) {
      state.latestItems = action.payload || [];
    },
    clearNotifications(state) {
      state.unreadCount = 0;
      state.latestItems = [];
    },
  },
});

export const {
  setUnreadCount,
  pushNotification,
  setLatestNotifications,
  clearNotifications,
} = notificationSlice.actions;
export default notificationSlice.reducer;

import * as notificationService from '../services/notification.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.listNotifications(
    req.user._id,
    req.query,
    req.user.role
  );
  return ApiResponse.paginated(res, {
    items: result.items,
    total: result.total,
    page: result.page,
    limit: result.limit,
    extra: {
      unreadCount: result.unreadCount,
      allowedTypes: result.allowedTypes,
      role: req.user.role,
    },
  });
});

export const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await notificationService.getUnreadNotificationCount(req.user._id, req.user.role);
  return ApiResponse.success(res, { data: { count } });
});

export const markRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markNotificationRead(
    req.user._id,
    req.params.id,
    req.user.role
  );
  return ApiResponse.success(res, { data: result });
});

export const markAllRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllNotificationsRead(req.user._id, req.user.role);
  return ApiResponse.success(res, { message: 'All notifications marked as read', data: result });
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const result = await notificationService.deleteNotification(
    req.user._id,
    req.params.id,
    req.user.role
  );
  return ApiResponse.success(res, { message: 'Notification deleted', data: result });
});

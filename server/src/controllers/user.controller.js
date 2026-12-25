import * as userService from '../services/user.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMyProfile = asyncHandler(async (req, res) => {
  return ApiResponse.success(res, {
    data: req.user.toPublicProfile({ viewerId: req.user._id }),
  });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const updated = await userService.updateProfile(req.user._id, req.body);
  return ApiResponse.success(res, { message: 'Profile updated', data: updated });
});

export const updateMyPassword = asyncHandler(async (req, res) => {
  const result = await userService.updatePassword(req.user._id, req.body);
  return ApiResponse.success(res, { message: result.message });
});

export const updateMyPrivacy = asyncHandler(async (req, res) => {
  const updated = await userService.updatePrivacy(req.user._id, req.body);
  return ApiResponse.success(res, { message: 'Privacy settings updated', data: updated });
});

export const updateMyNotifications = asyncHandler(async (req, res) => {
  const updated = await userService.updateNotificationPreferences(req.user._id, req.body);
  return ApiResponse.success(res, { message: 'Notification preferences updated', data: updated });
});

export const uploadMyAvatar = asyncHandler(async (req, res) => {
  const updated = await userService.uploadAvatar(req.user._id, req.file);
  return ApiResponse.success(res, { message: 'Profile image updated', data: updated });
});

export const getUserProfile = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id, req.user);
  return ApiResponse.success(res, { data: user });
});

export const listUsers = asyncHandler(async (req, res) => {
  const result = await userService.listUsers(req.query, req.user);
  return ApiResponse.paginated(res, result);
});

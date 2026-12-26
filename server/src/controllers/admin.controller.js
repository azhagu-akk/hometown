import * as adminService from '../services/admin.service.js';
import * as reportService from '../services/report.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const dashboard = asyncHandler(async (_req, res) => {
  const data = await adminService.getDashboardOverview();
  return ApiResponse.success(res, { data });
});

export const analytics = asyncHandler(async (req, res) => {
  const days = Math.min(90, Math.max(7, parseInt(req.query.days, 10) || 14));
  const data = await adminService.getAnalyticsCharts(days);
  return ApiResponse.success(res, { data });
});

export const listUsers = asyncHandler(async (req, res) => {
  const result = await adminService.adminListUsers(req.query);
  return ApiResponse.paginated(res, result);
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await adminService.adminUpdateUserStatus(req.params.id, req.body, req.user, req);
  return ApiResponse.success(res, { message: 'User status updated', data: user });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const user = await adminService.adminUpdateUserRole(req.params.id, req.body, req.user, req);
  return ApiResponse.success(res, { message: 'User role updated', data: user });
});

export const listCommunities = asyncHandler(async (req, res) => {
  const result = await adminService.adminListCommunities(req.query);
  return ApiResponse.paginated(res, result);
});

export const listPendingMembershipRequests = asyncHandler(async (req, res) => {
  const result = await adminService.adminListPendingMembershipRequests(req.query);
  return ApiResponse.paginated(res, result);
});

export const approveCommunity = asyncHandler(async (req, res) => {
  const community = await adminService.adminApproveCommunity(req.params.id, req.body, req.user, req);
  return ApiResponse.success(res, { message: 'Community approval status updated', data: community });
});

export const assignStaff = asyncHandler(async (req, res) => {
  const community = await adminService.adminAssignCommunityStaff(req.params.id, req.body, req.user, req);
  return ApiResponse.success(res, { message: 'Community staff updated', data: community });
});

export const listPosts = asyncHandler(async (req, res) => {
  const result = await adminService.adminListPosts(req.query);
  return ApiResponse.paginated(res, result);
});

export const listEvents = asyncHandler(async (req, res) => {
  const result = await adminService.adminListEvents(req.query);
  return ApiResponse.paginated(res, result);
});

export const listReports = asyncHandler(async (req, res) => {
  const result = await reportService.listReports(req.query, req.user);
  return ApiResponse.paginated(res, result);
});

export const listActivityLogs = asyncHandler(async (req, res) => {
  const result = await adminService.adminListActivityLogs(req.query);
  return ApiResponse.paginated(res, result);
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await adminService.adminCreateCategory(req.body, req.user);
  return ApiResponse.created(res, { message: 'Category created', data: category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await adminService.adminUpdateCategory(req.params.id, req.body);
  return ApiResponse.success(res, { message: 'Category updated', data: category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  await adminService.adminDeleteCategory(req.params.id);
  return ApiResponse.success(res, { message: 'Category deleted' });
});

export const listSettings = asyncHandler(async (_req, res) => {
  const settings = await adminService.adminListSettings();
  return ApiResponse.success(res, { data: settings });
});

export const upsertSetting = asyncHandler(async (req, res) => {
  const setting = await adminService.adminUpsertSetting(req.body, req.user, req);
  return ApiResponse.success(res, { message: 'Setting saved', data: setting });
});

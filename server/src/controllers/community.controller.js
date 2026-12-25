import * as communityService from '../services/community.service.js';
import { MEMBERSHIP_STATUS } from '../constants/enums.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listCommunities = asyncHandler(async (req, res) => {
  const result = await communityService.listCommunities(req.query, req.user);
  return ApiResponse.paginated(res, result);
});

export const getRecommendations = asyncHandler(async (req, res) => {
  const limit = Math.min(12, parseInt(req.query.limit, 10) || 6);
  const items = await communityService.getRecommendedCommunities(req.user, limit);
  return ApiResponse.success(res, { data: items });
});

export const checkDuplicate = asyncHandler(async (req, res) => {
  const result = await communityService.checkDuplicateCommunity(req.query);
  return ApiResponse.success(res, { data: result });
});

export const createCommunity = asyncHandler(async (req, res) => {
  const community = await communityService.createCommunity(req.body, req.user, req);
  const message =
    community.approvalStatus === 'APPROVED'
      ? 'Community created and published'
      : 'Community submitted for admin approval';
  return ApiResponse.created(res, { message, data: community });
});

export const getCommunity = asyncHandler(async (req, res) => {
  const community = await communityService.getCommunityBySlugOrId(req.params.slug, req.user);
  return ApiResponse.success(res, { data: community });
});

export const updateCommunity = asyncHandler(async (req, res) => {
  const community = await communityService.updateCommunity(req.params.id, req.body, req.user, req);
  return ApiResponse.success(res, { message: 'Community updated', data: community });
});

export const uploadMedia = asyncHandler(async (req, res) => {
  const community = await communityService.uploadCommunityImages(req.params.id, req.files, req.user);
  return ApiResponse.success(res, { message: 'Community images updated', data: community });
});

export const deleteCommunity = asyncHandler(async (req, res) => {
  await communityService.deleteCommunity(req.params.id, req.user, req);
  return ApiResponse.success(res, { message: 'Community deleted' });
});

export const joinCommunity = asyncHandler(async (req, res) => {
  const result = await communityService.joinCommunity(req.params.id, req.user, req.body?.message);
  const message = result.joined
    ? 'You have joined the community'
    : 'Join request sent for approval';
  return ApiResponse.success(res, { message, data: result });
});

export const leaveCommunity = asyncHandler(async (req, res) => {
  const result = await communityService.leaveCommunity(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Left community', data: result });
});

export const listMembers = asyncHandler(async (req, res) => {
  const result = await communityService.listCommunityMembers(
    req.params.id,
    req.query,
    MEMBERSHIP_STATUS.APPROVED
  );
  return ApiResponse.paginated(res, result);
});

export const listRequests = asyncHandler(async (req, res) => {
  const result = await communityService.listCommunityMembers(
    req.params.id,
    req.query,
    MEMBERSHIP_STATUS.PENDING
  );
  return ApiResponse.paginated(res, result);
});

export const updateMembership = asyncHandler(async (req, res) => {
  const result = await communityService.updateMembership(
    req.params.id,
    req.params.membershipId,
    req.body,
    req.user,
    req
  );
  return ApiResponse.success(res, { message: 'Membership updated', data: result });
});

export const getDashboard = asyncHandler(async (req, res) => {
  const data = await communityService.getCommunityDashboardData(req.params.id, req.user);
  return ApiResponse.success(res, { data });
});

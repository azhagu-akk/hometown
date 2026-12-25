import { MEMBERSHIP_ROLES, MEMBERSHIP_STATUS, ROLES } from '../constants/enums.js';
import { Community, CommunityMembership } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const requireRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(ApiError.unauthorized());
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(ApiError.forbidden('You lack the required role for this action'));
  }
  return next();
};

export async function getUserCommunityRole(user, communityId) {
  if (!user) return null;
  if (user.role === ROLES.SUPER_ADMIN) {
    return 'SUPER_ADMIN';
  }
  const community = await Community.findById(communityId).select('createdBy admins moderators isDeleted');
  if (!community || community.isDeleted) return null;

  const uid = String(user._id);
  if (community.admins?.some((id) => String(id) === uid)) {
    return MEMBERSHIP_ROLES.ADMIN;
  }
  if (community.moderators?.some((id) => String(id) === uid)) {
    return MEMBERSHIP_ROLES.MODERATOR;
  }

  const membership = await CommunityMembership.findOne({
    community: communityId,
    user: user._id,
    status: MEMBERSHIP_STATUS.APPROVED,
  }).select('role');

  return membership ? membership.role : null;
}

export const requireCommunityRole = (allowedRoles = [MEMBERSHIP_ROLES.ADMIN]) =>
  asyncHandler(async (req, _res, next) => {
    const communityId = req.params.communityId || req.params.id || req.body?.community;
    if (!communityId) {
      throw ApiError.badRequest('Community ID is required');
    }
    if (req.user.role === ROLES.SUPER_ADMIN) {
      req.communityRole = 'SUPER_ADMIN';
      return next();
    }
    const role = await getUserCommunityRole(req.user, communityId);
    if (!role || !allowedRoles.includes(role)) {
      throw ApiError.forbidden('Insufficient community permissions');
    }
    req.communityRole = role;
    next();
  });

import {
  ActivityLog,
  Category,
  Community,
  CommunityMembership,
  Event,
  EventRegistration,
  PlatformSetting,
  Post,
  Report,
  User,
} from '../models/index.js';
import {
  ACCOUNT_STATUS,
  CATEGORY_SCOPE_COLORS,
  COMMUNITY_APPROVAL,
  MEMBERSHIP_ROLES,
  MEMBERSHIP_STATUS,
  NOTIFICATION_TYPES,
  REPORT_STATUS,
  ROLES,
} from '../constants/enums.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { escapeRegex, slugify } from '../utils/slugify.js';
import { createNotification } from './notification.service.js';
import { logActivity } from './activityLog.service.js';

function getDaysAgo(days) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - days);
  return d;
}

export async function getDashboardOverview() {
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = getDaysAgo(30);
  const activeCommunityIds = await Community.find({ isDeleted: false }).distinct('_id');

  const [
    totalUsers,
    dailyActiveUsers,
    monthlyActiveUsers,
    suspendedUsers,
    totalCommunities,
    pendingCommunities,
    pendingMembershipRequests,
    totalPosts,
    totalEvents,
    totalRegistrations,
    pendingReports,
    avgResolutionAgg,
    engagementAgg,
  ] = await Promise.all([
    User.countDocuments({ isDeleted: false }),
    User.countDocuments({ isDeleted: false, lastActiveAt: { $gte: oneDayAgo } }),
    User.countDocuments({ isDeleted: false, lastActiveAt: { $gte: thirtyDaysAgo } }),
    User.countDocuments({ isDeleted: false, accountStatus: ACCOUNT_STATUS.SUSPENDED }),
    Community.countDocuments({ isDeleted: false, approvalStatus: COMMUNITY_APPROVAL.APPROVED }),
    Community.countDocuments({ isDeleted: false, approvalStatus: COMMUNITY_APPROVAL.PENDING }),
    CommunityMembership.countDocuments({
      status: MEMBERSHIP_STATUS.PENDING,
      community: { $in: activeCommunityIds },
    }),
    Post.countDocuments({ isDeleted: false }),
    Event.countDocuments({ isDeleted: false }),
    EventRegistration.countDocuments({ status: 'REGISTERED' }),
    Report.countDocuments({ status: { $in: [REPORT_STATUS.PENDING, REPORT_STATUS.UNDER_REVIEW] } }),
    Report.aggregate([
      { $match: { resolvedAt: { $ne: null } } },
      {
        $project: {
          hours: { $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 3600000] },
        },
      },
      { $group: { _id: null, avgHours: { $avg: '$hours' } } },
    ]),
    Post.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: null,
          likes: { $sum: '$likeCount' },
          comments: { $sum: '$commentCount' },
          shares: { $sum: '$shareCount' },
        },
      },
    ]),
  ]);

  const totalEng = engagementAgg[0]
    ? engagementAgg[0].likes + engagementAgg[0].comments + engagementAgg[0].shares
    : 0;
  const engagementRate = totalPosts > 0 ? Number(((totalEng / totalPosts) * 1).toFixed(2)) : 0;
  const avgReportResolutionHours = avgResolutionAgg[0]
    ? Number(avgResolutionAgg[0].avgHours.toFixed(1))
    : 0;

  return {
    totalUsers,
    activeUsers: monthlyActiveUsers,
    dailyActiveUsers,
    monthlyActiveUsers,
    suspendedUsers,
    totalCommunities,
    pendingCommunities,
    pendingMembershipRequests,
    totalPosts,
    totalEvents,
    totalEventRegistrations: totalRegistrations,
    pendingReports,
    avgReportResolutionHours,
    engagementRate,
    totalEngagement: totalEng,
  };
}

export async function getAnalyticsCharts(days = 14) {
  const startDate = getDaysAgo(days - 1);

  const [userTrend, communityTrend, postTrend, eventTrend, reportsByReason, topCommunities, usersByRole, communitiesByType] =
    await Promise.all([
      User.aggregate([
        { $match: { isDeleted: false, createdAt: { $gte: startDate } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Community.aggregate([
        { $match: { isDeleted: false, createdAt: { $gte: startDate } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Post.aggregate([
        { $match: { isDeleted: false, createdAt: { $gte: startDate } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      EventRegistration.aggregate([
        { $match: { status: 'REGISTERED', createdAt: { $gte: startDate } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Report.aggregate([
        { $group: { _id: '$reason', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Community.find({ isDeleted: false, approvalStatus: COMMUNITY_APPROVAL.APPROVED })
        .sort({ memberCount: -1 })
        .limit(6)
        .select('name memberCount postCount eventCount')
        .lean(),
      User.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$role', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Community.aggregate([
        { $match: { isDeleted: false } },
        { $group: { _id: '$type', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

  const labels = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    labels.push(getDaysAgo(i).toISOString().slice(0, 10));
  }

  const toMap = (arr) => new Map(arr.map((x) => [x._id, x.count]));
  const uMap = toMap(userTrend);
  const cMap = toMap(communityTrend);
  const pMap = toMap(postTrend);
  const eMap = toMap(eventTrend);

  const timeline = labels.map((date) => ({
    date: date.slice(5),
    users: uMap.get(date) || 0,
    communities: cMap.get(date) || 0,
    posts: pMap.get(date) || 0,
    registrations: eMap.get(date) || 0,
  }));

  return {
    timeline,
    reportsByReason: reportsByReason.map((r) => ({ reason: r._id, count: r.count })),
    topCommunities,
    usersByRole: usersByRole.map((r) => ({ role: r._id, count: r.count })),
    communitiesByType: communitiesByType.map((c) => ({ type: c._id, count: c.count })),
  };
}

export async function adminListUsers(query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const filter = { isDeleted: false };
  if (query.role) filter.role = query.role;
  if (query.accountStatus) filter.accountStatus = query.accountStatus;
  if (query.search) {
    const r = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ fullName: r }, { username: r }, { email: r }, { hometown: r }];
  }

  const [items, total] = await Promise.all([
    User.find(filter).sort({ updatedAt: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  const sanitized = items.map((u) => {
    delete u.passwordHash;
    delete u.refreshTokens;
    return u;
  });

  return { items: sanitized, total, page, limit };
}

export async function adminUpdateUserStatus(userId, { accountStatus, reason }, actor, req) {
  if (String(userId) === String(actor._id)) {
    throw ApiError.badRequest('You cannot suspend or alter your own admin status');
  }
  const user = await User.findByIdAndUpdate(
    userId,
    {
      $set: {
        accountStatus,
        ...(accountStatus === ACCOUNT_STATUS.SUSPENDED ? { refreshTokens: [] } : {}),
      },
    },
    { new: true }
  );
  if (!user) throw ApiError.notFound('User not found');

  await logActivity({
    actor: actor._id,
    action: 'ADMIN_USER_STATUS_UPDATED',
    entityType: 'USER',
    entityId: user._id,
    details: { accountStatus, reason },
    req,
  });

  return user.toPublicProfile({ isAdmin: true });
}

export async function adminUpdateUserRole(userId, { role }, actor, req) {
  if (String(userId) === String(actor._id) && role !== ROLES.SUPER_ADMIN) {
    throw ApiError.badRequest('Super Admin cannot demote themselves');
  }
  const user = await User.findByIdAndUpdate(userId, { $set: { role } }, { new: true });
  if (!user) throw ApiError.notFound('User not found');

  await logActivity({
    actor: actor._id,
    action: 'ADMIN_USER_ROLE_UPDATED',
    entityType: 'USER',
    entityId: user._id,
    details: { role },
    req,
  });

  return user.toPublicProfile({ isAdmin: true });
}

export async function adminListCommunities(query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const filter = { isDeleted: false };
  if (query.approvalStatus) filter.approvalStatus = query.approvalStatus;
  if (query.type) filter.type = query.type;
  if (query.search) {
    const r = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ name: r }, { locationName: r }, { state: r }];
  }

  const [items, total] = await Promise.all([
    Community.find(filter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'fullName username email')
      .populate('admins', 'fullName username email')
      .lean(),
    Community.countDocuments(filter),
  ]);

  return { items, total, page, limit };
}

export async function adminListPendingMembershipRequests(query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const activeCommunityIds = await Community.find({ isDeleted: false }).distinct('_id');
  const filter = {
    status: MEMBERSHIP_STATUS.PENDING,
    community: { $in: activeCommunityIds },
  };
  if (query.community) {
    filter.community = query.community;
  }

  const [items, total] = await Promise.all([
    CommunityMembership.find(filter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('community', 'name slug locationName district state type visibility')
      .populate('user', 'fullName username email hometown profileImage')
      .lean(),
    CommunityMembership.countDocuments(filter),
  ]);

  return { items, total, page, limit };
}

export async function adminApproveCommunity(communityId, body, actor, req) {
  const community = await Community.findOne({ _id: communityId, isDeleted: false });
  if (!community) throw ApiError.notFound('Community not found');

  community.approvalStatus = body.approvalStatus;
  if (body.isFeatured !== undefined) community.isFeatured = body.isFeatured;
  if (body.approvalStatus === COMMUNITY_APPROVAL.APPROVED) {
    community.approvedBy = actor._id;
    community.approvedAt = new Date();
    community.rejectionReason = '';
    await User.updateOne(
      { _id: community.createdBy, role: ROLES.USER },
      { $set: { role: ROLES.COMMUNITY_ADMIN } }
    );
  } else if (body.approvalStatus === COMMUNITY_APPROVAL.REJECTED) {
    community.rejectionReason = body.rejectionReason || '';
  }
  await community.save();

  await createNotification({
    recipient: community.createdBy,
    actor: actor._id,
    type:
      body.approvalStatus === COMMUNITY_APPROVAL.APPROVED
        ? NOTIFICATION_TYPES.COMMUNITY_APPROVED
        : NOTIFICATION_TYPES.COMMUNITY_REJECTED,
    title:
      body.approvalStatus === COMMUNITY_APPROVAL.APPROVED
        ? `${community.name} is now live!`
        : `Update on ${community.name}`,
    message:
      body.approvalStatus === COMMUNITY_APPROVAL.APPROVED
        ? `Your community "${community.name}" was approved and is now discoverable.`
        : `Your community request was marked ${body.approvalStatus}. ${body.rejectionReason || ''}`,
    link: body.approvalStatus === COMMUNITY_APPROVAL.APPROVED ? `/communities/${community.slug}` : '/my-communities',
    entityType: 'COMMUNITY',
    entityId: community._id,
  });

  await logActivity({
    actor: actor._id,
    action: 'ADMIN_COMMUNITY_APPROVAL',
    entityType: 'COMMUNITY',
    entityId: community._id,
    community: community._id,
    details: body,
    req,
  });

  return community;
}

export async function adminAssignCommunityStaff(communityId, { userId, action }, actor, req) {
  const community = await Community.findOne({ _id: communityId, isDeleted: false });
  if (!community) throw ApiError.notFound('Community not found');

  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');

  if (action === 'ADD_ADMIN') {
    await Community.updateOne({ _id: community._id }, { $addToSet: { admins: user._id } });
    await CommunityMembership.findOneAndUpdate(
      { community: community._id, user: user._id },
      { $set: { role: MEMBERSHIP_ROLES.ADMIN, status: MEMBERSHIP_STATUS.APPROVED, joinedAt: new Date() } },
      { upsert: true }
    );
    if (user.role === ROLES.USER || user.role === ROLES.MODERATOR) {
      user.role = ROLES.COMMUNITY_ADMIN;
      await user.save();
    }
  } else if (action === 'REMOVE_ADMIN') {
    await Community.updateOne({ _id: community._id }, { $pull: { admins: user._id } });
    await CommunityMembership.updateOne(
      { community: community._id, user: user._id },
      { $set: { role: MEMBERSHIP_ROLES.MEMBER } }
    );
  } else if (action === 'ADD_MODERATOR') {
    await Community.updateOne({ _id: community._id }, { $addToSet: { moderators: user._id } });
    await CommunityMembership.findOneAndUpdate(
      { community: community._id, user: user._id },
      { $set: { role: MEMBERSHIP_ROLES.MODERATOR, status: MEMBERSHIP_STATUS.APPROVED, joinedAt: new Date() } },
      { upsert: true }
    );
    if (user.role === ROLES.USER) {
      user.role = ROLES.MODERATOR;
      await user.save();
    }
  } else if (action === 'REMOVE_MODERATOR') {
    await Community.updateOne({ _id: community._id }, { $pull: { moderators: user._id } });
    await CommunityMembership.updateOne(
      { community: community._id, user: user._id },
      { $set: { role: MEMBERSHIP_ROLES.MEMBER } }
    );
  }

  await logActivity({
    actor: actor._id,
    action: 'ADMIN_ASSIGN_STAFF',
    entityType: 'COMMUNITY',
    entityId: community._id,
    community: community._id,
    details: { userId, action },
    req,
  });

  return Community.findById(community._id)
    .populate('admins', 'fullName username email')
    .populate('moderators', 'fullName username email')
    .lean();
}

export async function adminListPosts(query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const filter = { isDeleted: false };
  if (query.moderationStatus) filter.moderationStatus = query.moderationStatus;
  if (query.community) filter.community = query.community;

  const [items, total] = await Promise.all([
    Post.find(filter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'fullName username')
      .populate('community', 'name slug')
      .lean(),
    Post.countDocuments(filter),
  ]);
  return { items, total, page, limit };
}

export async function adminListEvents(query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const filter = { isDeleted: false };
  if (query.status) filter.status = query.status;

  const [items, total] = await Promise.all([
    Event.find(filter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('organizer', 'fullName username')
      .populate('community', 'name slug')
      .lean(),
    Event.countDocuments(filter),
  ]);
  return { items, total, page, limit };
}

export async function adminListActivityLogs(query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const filter = {};
  if (query.action) filter.action = new RegExp(escapeRegex(query.action), 'i');

  const [items, total] = await Promise.all([
    ActivityLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('actor', 'fullName username role')
      .populate('community', 'name slug')
      .lean(),
    ActivityLog.countDocuments(filter),
  ]);
  return { items, total, page, limit };
}

export async function adminCreateCategory(data, actor) {
  const slug = slugify(data.name);
  const scope = data.scope || 'GENERAL';
  const category = await Category.create({
    ...data,
    scope,
    color: CATEGORY_SCOPE_COLORS[scope] || CATEGORY_SCOPE_COLORS.GENERAL,
    slug,
    createdBy: actor._id,
  });
  return category;
}

export async function adminUpdateCategory(id, data) {
  const updates = { ...data };
  if (data.name) updates.slug = slugify(data.name);
  if (data.scope) {
    updates.color = CATEGORY_SCOPE_COLORS[data.scope] || CATEGORY_SCOPE_COLORS.GENERAL;
  }
  const category = await Category.findByIdAndUpdate(id, { $set: updates }, { new: true });
  if (!category) throw ApiError.notFound('Category not found');
  return category;
}

export async function adminDeleteCategory(id) {
  const deleted = await Category.findByIdAndDelete(id);
  if (!deleted) throw ApiError.notFound('Category not found');
  return { deleted: true };
}

export async function adminListSettings() {
  return PlatformSetting.find().sort({ updatedAt: -1, createdAt: -1 }).lean();
}

export async function adminUpsertSetting({ key, value, description, category }, actor, req) {
  const setting = await PlatformSetting.findOneAndUpdate(
    { key },
    { $set: { value, description, category, updatedBy: actor._id } },
    { upsert: true, new: true }
  );

  await logActivity({
    actor: actor._id,
    action: 'PLATFORM_SETTING_UPDATED',
    entityType: 'PLATFORM_SETTING',
    details: { key, value },
    req,
  });

  return setting;
}

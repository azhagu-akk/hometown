import {
  Community,
  CommunityMembership,
  Event,
  Post,
  User,
} from '../models/index.js';
import {
  COMMUNITY_APPROVAL,
  COMMUNITY_VISIBILITY,
  MEMBERSHIP_ROLES,
  MEMBERSHIP_STATUS,
  NOTIFICATION_TYPES,
  ROLES,
} from '../constants/enums.js';
import { deleteImageByPublicId, uploadImageBuffer } from '../config/cloudinary.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { buildCommunityNormalizedKey, escapeRegex, slugify } from '../utils/slugify.js';
import { createNotification, notifyMany } from './notification.service.js';
import { logActivity } from './activityLog.service.js';

async function generateUniqueSlug(name) {
  const base = slugify(name) || 'community';
  let candidate = base;
  let suffix = 1;
  while (await Community.exists({ slug: candidate })) {
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
  return candidate;
}

export async function checkDuplicateCommunity({ name, locationName, district, state, country }) {
  const normalizedKey = buildCommunityNormalizedKey({ name, locationName, district, state, country });
  const exact = await Community.findOne({ normalizedKey, isDeleted: false }).select(
    'name slug locationName district state country approvalStatus'
  );
  if (exact) {
    return { isDuplicate: true, existing: exact };
  }

  const nameRegex = new RegExp(`^${escapeRegex(name || '')}$`, 'i');
  const locRegex = new RegExp(`^${escapeRegex(locationName || '')}$`, 'i');
  const similar = await Community.findOne({
    isDeleted: false,
    name: nameRegex,
    locationName: locRegex,
    state: new RegExp(`^${escapeRegex(state || '')}$`, 'i'),
  }).select('name slug locationName district state country approvalStatus');

  return { isDuplicate: Boolean(similar), existing: similar || null };
}

export async function listCommunities(query = {}, viewer = null) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const filter = { isDeleted: false };

  const isSuperAdmin = viewer?.role === ROLES.SUPER_ADMIN;
  if (query.mine === 'true' && viewer) {
    const memberships = await CommunityMembership.find({
      user: viewer._id,
      status: { $in: [MEMBERSHIP_STATUS.APPROVED, MEMBERSHIP_STATUS.PENDING] },
    }).select('community status role');

    const ids = memberships.map((m) => m.community);
    filter.$or = [{ _id: { $in: ids } }, { createdBy: viewer._id }];
  } else if (isSuperAdmin && query.approvalStatus) {
    filter.approvalStatus = query.approvalStatus;
  } else if (!isSuperAdmin) {
    filter.approvalStatus = COMMUNITY_APPROVAL.APPROVED;
  }

  if (query.type) filter.type = query.type;
  if (query.visibility) filter.visibility = query.visibility;
  if (query.featured === 'true') filter.isFeatured = true;
  if (query.state) filter.state = new RegExp(escapeRegex(query.state.trim()), 'i');
  if (query.district) filter.district = new RegExp(escapeRegex(query.district.trim()), 'i');
  if (query.location) filter.locationName = new RegExp(escapeRegex(query.location.trim()), 'i');
  if (query.category) filter.categories = new RegExp(escapeRegex(query.category.trim()), 'i');
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    const searchCond = {
      $or: [
        { name: regex },
        { locationName: regex },
        { district: regex },
        { state: regex },
        { description: regex },
      ],
    };
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, searchCond];
      delete filter.$or;
    } else {
      Object.assign(filter, searchCond);
    }
  }

  let sortOption = { updatedAt: -1, createdAt: -1 };
  if (query.sort === 'popular') sortOption = { memberCount: -1, updatedAt: -1 };
  if (query.sort === 'newest' || query.sort === 'recent') sortOption = { updatedAt: -1, createdAt: -1 };
  if (query.sort === 'name') sortOption = { name: 1 };
  if (query.sort === 'active') sortOption = { postCount: -1, memberCount: -1 };

  const [communities, total] = await Promise.all([
    Community.find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'fullName username profileImage')
      .lean(),
    Community.countDocuments(filter),
  ]);

  let membershipMap = new Map();
  if (viewer && communities.length) {
    const memberships = await CommunityMembership.find({
      user: viewer._id,
      community: { $in: communities.map((c) => c._id) },
    })
      .select('community status role')
      .lean();
    membershipMap = new Map(memberships.map((m) => [String(m.community), m]));
  }

  const items = communities.map((c) => {
    const mem = membershipMap.get(String(c._id));
    return {
      ...c,
      myMembership: mem ? { status: mem.status, role: mem.role } : null,
    };
  });

  return { items, total, page, limit };
}

export async function getRecommendedCommunities(user, limit = 6) {
  const myMemberships = await CommunityMembership.find({
    user: user._id,
    status: { $in: [MEMBERSHIP_STATUS.APPROVED, MEMBERSHIP_STATUS.PENDING] },
  })
    .select('community status')
    .lean();

  const memberSet = new Set(myMemberships.map((m) => String(m.community)));
  const candidates = await Community.find({
    isDeleted: false,
    approvalStatus: COMMUNITY_APPROVAL.APPROVED,
  })
    .limit(50)
    .lean();

  const hometown = (user.hometown || '').toLowerCase().trim();
  const district = (user.district || '').toLowerCase().trim();
  const state = (user.state || '').toLowerCase().trim();
  const interests = (user.interests || []).map((i) => i.toLowerCase());

  const scoreCommunity = (c) => {
    let score = 0;
    const reasons = [];
    if (hometown && (c.locationName.toLowerCase().includes(hometown) || c.name.toLowerCase().includes(hometown))) {
      score += 50;
      reasons.push('Matches your hometown');
    }
    if (district && c.district?.toLowerCase() === district) {
      score += 30;
      reasons.push('Same district');
    }
    if (state && c.state?.toLowerCase() === state) {
      score += 18;
      reasons.push('Same state');
    }
    const matchingInterests = (c.categories || []).filter((cat) =>
      interests.includes(cat.toLowerCase())
    );
    if (matchingInterests.length) {
      score += matchingInterests.length * 10;
      reasons.push(`Matches interests: ${matchingInterests.join(', ')}`);
    }
    score += Math.min(20, c.memberCount * 0.5 + c.postCount * 0.3);
    if (c.isFeatured) score += 8;

    return {
      ...c,
      isAlreadyMember: memberSet.has(String(c._id)),
      recommendationScore: Math.round(score),
      recommendationReason: reasons[0] || 'Popular active community',
    };
  };

  // Prioritize unjoined communities; backfill with top matching hubs if user already joined most
  const unjoined = candidates
    .filter((c) => !memberSet.has(String(c._id)))
    .map(scoreCommunity)
    .sort((a, b) => b.recommendationScore - a.recommendationScore);

  if (unjoined.length >= limit) {
    return unjoined.slice(0, limit);
  }

  const joined = candidates
    .filter((c) => memberSet.has(String(c._id)))
    .map((c) => {
      const scored = scoreCommunity(c);
      return {
        ...scored,
        recommendationReason: `Already joined • ${scored.recommendationReason}`,
      };
    })
    .sort((a, b) => b.recommendationScore - a.recommendationScore);

  return [...unjoined, ...joined].slice(0, limit);
}

export async function createCommunity(data, creator, req) {
  const normalizedKey = buildCommunityNormalizedKey(data);
  const dup = await checkDuplicateCommunity(data);
  if (dup.isDuplicate) {
    throw ApiError.conflict(
      `A similar community ("${dup.existing.name}") already exists for this location`,
      { existingSlug: dup.existing.slug, status: dup.existing.approvalStatus }
    );
  }

  const slug = await generateUniqueSlug(data.name);
  const isSuperAdmin = creator.role === ROLES.SUPER_ADMIN;

  const community = await Community.create({
    name: data.name,
    slug,
    normalizedKey,
    type: data.type,
    locationName: data.locationName,
    district: data.district || '',
    state: data.state,
    country: data.country || 'India',
    description: data.description,
    categories: data.categories || [],
    rules: data.rules || [],
    visibility: data.visibility || COMMUNITY_VISIBILITY.PUBLIC,
    isFeatured: isSuperAdmin ? Boolean(data.isFeatured) : false,
    approvalStatus: isSuperAdmin ? COMMUNITY_APPROVAL.APPROVED : COMMUNITY_APPROVAL.PENDING,
    approvedBy: isSuperAdmin ? creator._id : null,
    approvedAt: isSuperAdmin ? new Date() : null,
    createdBy: creator._id,
    admins: [creator._id],
    memberCount: 1,
  });

  await CommunityMembership.create({
    community: community._id,
    user: creator._id,
    role: MEMBERSHIP_ROLES.ADMIN,
    status: MEMBERSHIP_STATUS.APPROVED,
    joinedAt: new Date(),
  });

  if (!isSuperAdmin) {
    const superAdmins = await User.find({ role: ROLES.SUPER_ADMIN, isDeleted: false }).select('_id');
    await notifyMany({
      recipients: superAdmins.map((a) => a._id),
      actor: creator._id,
      type: NOTIFICATION_TYPES.MEMBERSHIP_REQUEST,
      title: 'New community awaiting approval',
      message: `${creator.fullName} requested to create "${community.name}" (${community.locationName}, ${community.state}).`,
      link: '/admin?tab=approvals',
      entityType: 'COMMUNITY',
      entityId: community._id,
    });
  }

  await logActivity({
    actor: creator._id,
    action: 'COMMUNITY_CREATED',
    entityType: 'COMMUNITY',
    entityId: community._id,
    community: community._id,
    details: { name: community.name, approvalStatus: community.approvalStatus },
    req,
  });

  return community;
}

export async function getCommunityBySlugOrId(identifier, viewer = null) {
  const isObjectId = /^[a-fA-F0-9]{24}$/.test(identifier);
  const query = isObjectId ? { _id: identifier, isDeleted: false } : { slug: identifier.toLowerCase(), isDeleted: false };

  const community = await Community.findOne(query)
    .populate('createdBy', 'fullName username profileImage')
    .populate('admins', 'fullName username profileImage hometown role')
    .populate('moderators', 'fullName username profileImage hometown role')
    .lean();

  if (!community) {
    throw ApiError.notFound('Community not found');
  }

  const isSuperAdmin = viewer?.role === ROLES.SUPER_ADMIN;
  const isCreator = viewer && String(community.createdBy?._id || community.createdBy) === String(viewer._id);
  const isAdmin = viewer && community.admins?.some((a) => String(a._id || a) === String(viewer._id));

  if (community.approvalStatus !== COMMUNITY_APPROVAL.APPROVED && !isSuperAdmin && !isCreator && !isAdmin) {
    throw ApiError.notFound('Community not found or awaiting approval');
  }

  let myMembership = null;
  if (viewer) {
    const mem = await CommunityMembership.findOne({
      community: community._id,
      user: viewer._id,
    })
      .select('role status joinedAt')
      .lean();
    myMembership = mem || null;
  }

  const upcomingEventCount = await Event.countDocuments({
    community: community._id,
    isDeleted: false,
    status: 'UPCOMING',
    eventDate: { $gte: new Date() },
  });

  return {
    ...community,
    upcomingEventCount,
    myMembership,
  };
}

export async function updateCommunity(communityId, updates, actor, req) {
  const community = await Community.findOne({ _id: communityId, isDeleted: false });
  if (!community) throw ApiError.notFound('Community not found');

  const isSuperAdmin = actor.role === ROLES.SUPER_ADMIN;
  const baseAllowed = ['name', 'description', 'district', 'categories', 'rules', 'visibility'];
  const superAdminAllowed = ['type', 'locationName', 'state', 'country', 'isFeatured'];

  for (const key of baseAllowed) {
    if (updates[key] !== undefined) {
      community[key] = updates[key];
    }
  }

  if (isSuperAdmin) {
    for (const key of superAdminAllowed) {
      if (updates[key] !== undefined) {
        community[key] = updates[key];
      }
    }
  }

  // Recompute duplicate-detection key if name or location fields changed
  if (
    updates.name !== undefined ||
    updates.locationName !== undefined ||
    updates.district !== undefined ||
    updates.state !== undefined ||
    updates.country !== undefined
  ) {
    const newKey = buildCommunityNormalizedKey({
      name: community.name,
      locationName: community.locationName,
      district: community.district,
      state: community.state,
      country: community.country,
    });
    const clash = await Community.findOne({
      normalizedKey: newKey,
      _id: { $ne: community._id },
      isDeleted: false,
    }).select('_id name');
    if (clash) {
      throw ApiError.conflict(`Another community ("${clash.name}") already uses this name and location`);
    }
    community.normalizedKey = newKey;
  }

  await community.save();

  await logActivity({
    actor: actor._id,
    action: 'COMMUNITY_UPDATED',
    entityType: 'COMMUNITY',
    entityId: community._id,
    community: community._id,
    details: { fields: Object.keys(updates) },
    req,
  });

  return community;
}

export async function uploadCommunityImages(communityId, files, actor) {
  const community = await Community.findOne({ _id: communityId, isDeleted: false });
  if (!community) throw ApiError.notFound('Community not found');

  if (files?.coverImage?.[0]) {
    const uploaded = await uploadImageBuffer(files.coverImage[0].buffer, {
      folder: 'communities/covers',
      mimetype: files.coverImage[0].mimetype,
    });
    if (community.coverImage?.publicId) {
      await deleteImageByPublicId(community.coverImage.publicId);
    }
    community.coverImage = uploaded;
  }

  if (files?.profileImage?.[0]) {
    const uploaded = await uploadImageBuffer(files.profileImage[0].buffer, {
      folder: 'communities/profiles',
      mimetype: files.profileImage[0].mimetype,
    });
    if (community.profileImage?.publicId) {
      await deleteImageByPublicId(community.profileImage.publicId);
    }
    community.profileImage = uploaded;
  }

  await community.save();
  await logActivity({
    actor: actor._id,
    action: 'COMMUNITY_MEDIA_UPDATED',
    entityType: 'COMMUNITY',
    entityId: community._id,
    community: community._id,
  });
  return community;
}

export async function deleteCommunity(communityId, actor, req) {
  const community = await Community.findOne({ _id: communityId, isDeleted: false });
  if (!community) throw ApiError.notFound('Community not found');

  community.isDeleted = true;
  community.approvalStatus = COMMUNITY_APPROVAL.ARCHIVED;
  await community.save();

  await logActivity({
    actor: actor._id,
    action: 'COMMUNITY_DELETED',
    entityType: 'COMMUNITY',
    entityId: community._id,
    community: community._id,
    req,
  });

  return { deleted: true };
}

export async function joinCommunity(communityId, user, message = '') {
  const community = await Community.findOne({
    _id: communityId,
    isDeleted: false,
    approvalStatus: COMMUNITY_APPROVAL.APPROVED,
  });
  if (!community) {
    throw ApiError.notFound('Approved community not found');
  }

  let existing = await CommunityMembership.findOne({ community: community._id, user: user._id });
  if (existing) {
    if (existing.status === MEMBERSHIP_STATUS.APPROVED) {
      throw ApiError.conflict('You are already a member of this community');
    }
    if (existing.status === MEMBERSHIP_STATUS.PENDING) {
      throw ApiError.conflict('Your membership request is already pending review');
    }
  }

  const isPrivate = community.visibility === COMMUNITY_VISIBILITY.PRIVATE;
  const targetStatus = isPrivate ? MEMBERSHIP_STATUS.PENDING : MEMBERSHIP_STATUS.APPROVED;

  if (existing) {
    existing.status = targetStatus;
    existing.role = MEMBERSHIP_ROLES.MEMBER;
    existing.message = message;
    existing.joinedAt = targetStatus === MEMBERSHIP_STATUS.APPROVED ? new Date() : null;
    await existing.save();
  } else {
    existing = await CommunityMembership.create({
      community: community._id,
      user: user._id,
      role: MEMBERSHIP_ROLES.MEMBER,
      status: targetStatus,
      message,
      joinedAt: targetStatus === MEMBERSHIP_STATUS.APPROVED ? new Date() : null,
    });
  }

  if (targetStatus === MEMBERSHIP_STATUS.APPROVED) {
    await Community.updateOne({ _id: community._id }, { $inc: { memberCount: 1 } });
  } else {
    await notifyMany({
      recipients: community.admins || [],
      actor: user._id,
      type: NOTIFICATION_TYPES.MEMBERSHIP_REQUEST,
      title: `New join request in ${community.name}`,
      message: `${user.fullName} requested to join ${community.name}.`,
      link: `/communities/${community.slug}/manage`,
      entityType: 'COMMUNITY',
      entityId: community._id,
    });
  }

  return { membership: existing, joined: targetStatus === MEMBERSHIP_STATUS.APPROVED };
}

export async function leaveCommunity(communityId, user) {
  const community = await Community.findOne({ _id: communityId, isDeleted: false });
  if (!community) throw ApiError.notFound('Community not found');

  const membership = await CommunityMembership.findOne({ community: community._id, user: user._id });
  if (!membership || membership.status !== MEMBERSHIP_STATUS.APPROVED) {
    if (membership?.status === MEMBERSHIP_STATUS.PENDING) {
      membership.status = MEMBERSHIP_STATUS.LEFT;
      await membership.save();
      return { left: true, cancelledRequest: true };
    }
    throw ApiError.badRequest('You are not an active member of this community');
  }

  const isSoleAdmin =
    community.admins.length === 1 && String(community.admins[0]) === String(user._id);
  if (isSoleAdmin) {
    throw ApiError.badRequest('Assign another community admin before leaving');
  }

  membership.status = MEMBERSHIP_STATUS.LEFT;
  membership.role = MEMBERSHIP_ROLES.MEMBER;
  await membership.save();

  await Community.updateOne(
    { _id: community._id, memberCount: { $gt: 0 } },
    {
      $inc: { memberCount: -1 },
      $pull: { admins: user._id, moderators: user._id },
    }
  );

  return { left: true };
}

export async function listCommunityMembers(communityId, query = {}, statusFilter = MEMBERSHIP_STATUS.APPROVED) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const filter = { community: communityId, status: statusFilter };

  if (query.role) filter.role = query.role;

  const [memberships, total] = await Promise.all([
    CommunityMembership.find(filter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'fullName username profileImage hometown currentCity occupation role createdAt')
      .lean(),
    CommunityMembership.countDocuments(filter),
  ]);

  return { items: memberships, total, page, limit };
}

export async function updateMembership(communityId, membershipId, body, actor, req) {
  const community = await Community.findOne({ _id: communityId, isDeleted: false });
  if (!community) throw ApiError.notFound('Community not found');

  const membership = await CommunityMembership.findOne({
    _id: membershipId,
    community: community._id,
  });
  if (!membership) throw ApiError.notFound('Membership record not found');

  const prevStatus = membership.status;

  if (body.status) {
    if (
      body.status === MEMBERSHIP_STATUS.REMOVED &&
      membership.role === MEMBERSHIP_ROLES.ADMIN &&
      community.admins.length <= 1
    ) {
      throw ApiError.badRequest('Assign another community admin before removing the sole admin');
    }
    const actorIsAdmin =
      actor.role === ROLES.SUPER_ADMIN ||
      community.admins.some((id) => String(id) === String(actor._id));
    if (
      body.status === MEMBERSHIP_STATUS.REMOVED &&
      membership.role === MEMBERSHIP_ROLES.ADMIN &&
      !actorIsAdmin
    ) {
      throw ApiError.forbidden('Only a community admin or Super Admin can remove another admin');
    }

    membership.status = body.status;
    membership.reviewedBy = actor._id;
    membership.reviewedAt = new Date();
    if (body.status === MEMBERSHIP_STATUS.APPROVED && prevStatus !== MEMBERSHIP_STATUS.APPROVED) {
      membership.joinedAt = new Date();
      await Community.updateOne({ _id: community._id }, { $inc: { memberCount: 1 } });
      await createNotification({
        recipient: membership.user,
        actor: actor._id,
        type: NOTIFICATION_TYPES.MEMBERSHIP_APPROVED,
        title: `Welcome to ${community.name}!`,
        message: `Your request to join ${community.name} has been approved.`,
        link: `/communities/${community.slug}`,
        entityType: 'COMMUNITY',
        entityId: community._id,
      });
    } else if (body.status === MEMBERSHIP_STATUS.REJECTED) {
      await createNotification({
        recipient: membership.user,
        actor: actor._id,
        type: NOTIFICATION_TYPES.MEMBERSHIP_REJECTED,
        title: `Membership request update`,
        message: `Your request to join ${community.name} was not approved.`,
        link: '/discover',
        entityType: 'COMMUNITY',
        entityId: community._id,
      });
    } else if (body.status === MEMBERSHIP_STATUS.REMOVED && prevStatus !== MEMBERSHIP_STATUS.REMOVED) {
      if (prevStatus === MEMBERSHIP_STATUS.APPROVED) {
        await Community.updateOne(
          { _id: community._id, memberCount: { $gt: 0 } },
          {
            $inc: { memberCount: -1 },
            $pull: { admins: membership.user, moderators: membership.user },
          }
        );
      }
      membership.role = MEMBERSHIP_ROLES.MEMBER;
      await createNotification({
        recipient: membership.user,
        actor: actor._id,
        type: NOTIFICATION_TYPES.MODERATOR_ACTION,
        title: `Removed from ${community.name}`,
        message: `You have been removed from ${community.name} by a community administrator.`,
        link: '/discover',
        entityType: 'COMMUNITY',
        entityId: community._id,
      });
    }
  }

  if (body.role && membership.status === MEMBERSHIP_STATUS.APPROVED) {
    const actorIsAdmin =
      actor.role === ROLES.SUPER_ADMIN ||
      community.admins.some((id) => String(id) === String(actor._id));

    const prevRole = membership.role;

    if (body.role === MEMBERSHIP_ROLES.ADMIN || prevRole === MEMBERSHIP_ROLES.ADMIN) {
      if (!actorIsAdmin) {
        throw ApiError.forbidden('Only a community admin or Super Admin can assign or remove admins');
      }
    }

    if (
      prevRole === MEMBERSHIP_ROLES.ADMIN &&
      body.role !== MEMBERSHIP_ROLES.ADMIN &&
      community.admins.length <= 1
    ) {
      throw ApiError.badRequest('Assign another community admin before removing the sole admin');
    }

    if (body.role === MEMBERSHIP_ROLES.ADMIN) {
      await Community.updateOne(
        { _id: community._id },
        { $addToSet: { admins: membership.user }, $pull: { moderators: membership.user } }
      );
      await User.updateOne(
        { _id: membership.user, role: { $in: [ROLES.USER, ROLES.MODERATOR] } },
        { $set: { role: ROLES.COMMUNITY_ADMIN } }
      );
      if (prevRole !== MEMBERSHIP_ROLES.ADMIN) {
        await createNotification({
          recipient: membership.user,
          actor: actor._id,
          type: NOTIFICATION_TYPES.MODERATOR_ACTION,
          title: `You are now a Community Admin of ${community.name}`,
          message: `You have been promoted to Community Admin and can now manage members, requests, rules, and settings.`,
          link: `/communities/${community.slug}/manage`,
          entityType: 'COMMUNITY',
          entityId: community._id,
        });
      }
    } else if (body.role === MEMBERSHIP_ROLES.MODERATOR) {
      await Community.updateOne(
        { _id: community._id },
        { $addToSet: { moderators: membership.user }, $pull: { admins: membership.user } }
      );
      await User.updateOne(
        { _id: membership.user, role: ROLES.USER },
        { $set: { role: ROLES.MODERATOR } }
      );
    } else if (body.role === MEMBERSHIP_ROLES.MEMBER) {
      await Community.updateOne(
        { _id: community._id },
        { $pull: { admins: membership.user, moderators: membership.user } }
      );
      if (prevRole === MEMBERSHIP_ROLES.ADMIN) {
        await createNotification({
          recipient: membership.user,
          actor: actor._id,
          type: NOTIFICATION_TYPES.MODERATOR_ACTION,
          title: `Admin role updated in ${community.name}`,
          message: `Your role in ${community.name} was updated to Member.`,
          link: `/communities/${community.slug}`,
          entityType: 'COMMUNITY',
          entityId: community._id,
        });
      }
    }
    membership.role = body.role;
  }

  await membership.save();

  await logActivity({
    actor: actor._id,
    action: 'MEMBERSHIP_UPDATED',
    entityType: 'COMMUNITY_MEMBERSHIP',
    entityId: membership._id,
    community: community._id,
    details: body,
    req,
  });

  return membership;
}

export async function getCommunityDashboardData(communityId, viewer = null) {
  const community = await Community.findOne({ _id: communityId, isDeleted: false }).lean();
  if (!community) throw ApiError.notFound('Community not found');

  const canViewAnalytics = viewer?.role === ROLES.SUPER_ADMIN;

  const [pendingRequests, recentPosts, upcomingEvents] = await Promise.all([
    CommunityMembership.countDocuments({ community: community._id, status: MEMBERSHIP_STATUS.PENDING }),
    Post.find({ community: community._id, isDeleted: false })
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(5)
      .populate('author', 'fullName username profileImage')
      .lean(),
    Event.find({ community: community._id, isDeleted: false, status: 'UPCOMING' })
      .sort({ eventDate: 1 })
      .limit(5)
      .lean(),
  ]);

  const stats = {
    memberCount: community.memberCount,
    postCount: community.postCount,
    eventCount: community.eventCount,
    pendingRequests,
  };

  if (canViewAnalytics) {
    const [totalLikesAgg, pendingReports] = await Promise.all([
      Post.aggregate([
        { $match: { community: community._id, isDeleted: false } },
        {
          $group: {
            _id: null,
            likes: { $sum: '$likeCount' },
            comments: { $sum: '$commentCount' },
            shares: { $sum: '$shareCount' },
          },
        },
      ]),
      import('../models/index.js').then(({ Report }) =>
        Report.countDocuments({ community: community._id, status: { $in: ['PENDING', 'UNDER_REVIEW'] } })
      ),
    ]);
    const engagement = totalLikesAgg[0] || { likes: 0, comments: 0, shares: 0 };
    stats.pendingReports = pendingReports;
    stats.totalEngagement = engagement.likes + engagement.comments + engagement.shares;
    stats.likes = engagement.likes;
    stats.comments = engagement.comments;
    stats.shares = engagement.shares;
  }

  return {
    community,
    canViewAnalytics,
    stats,
    recentPosts,
    upcomingEvents,
  };
}

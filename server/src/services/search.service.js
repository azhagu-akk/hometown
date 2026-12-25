import {
  Category,
  Community,
  Event,
  EventRegistration,
  Post,
  User,
} from '../models/index.js';
import { COMMUNITY_APPROVAL, EVENT_STATUS, MODERATION_STATUS } from '../constants/enums.js';
import { escapeRegex } from '../utils/slugify.js';
import { getRecommendedCommunities } from './community.service.js';

export async function globalSearch(query = {}, viewer = null) {
  const q = String(query.q || '').trim();
  const limit = Math.min(20, Math.max(1, parseInt(query.limit, 10) || 8));
  const type = query.type || 'all';
  const regex = q ? new RegExp(escapeRegex(q), 'i') : null;

  const commFilter = { isDeleted: false, approvalStatus: COMMUNITY_APPROVAL.APPROVED };
  const postFilter = { isDeleted: false, moderationStatus: MODERATION_STATUS.ACTIVE };
  const eventFilter = { isDeleted: false };
  const userFilter = { isDeleted: false };

  if (query.state) {
    const s = new RegExp(escapeRegex(query.state.trim()), 'i');
    commFilter.state = s;
    eventFilter.state = s;
    userFilter.state = s;
  }
  if (query.district) {
    commFilter.district = new RegExp(escapeRegex(query.district.trim()), 'i');
  }
  if (query.location) {
    const l = new RegExp(escapeRegex(query.location.trim()), 'i');
    commFilter.locationName = l;
    eventFilter.city = l;
    userFilter.hometown = l;
  }
  if (query.communityType) commFilter.type = query.communityType;
  if (query.postCategory) postFilter.category = new RegExp(`^${escapeRegex(query.postCategory)}$`, 'i');
  if (query.eventCategory) eventFilter.category = query.eventCategory;

  if (regex) {
    commFilter.$or = [
      { name: regex },
      { locationName: regex },
      { district: regex },
      { state: regex },
      { description: regex },
    ];
    postFilter.$or = [{ title: regex }, { content: regex }, { tags: regex }, { category: regex }];
    eventFilter.$or = [{ title: regex }, { description: regex }, { venue: regex }, { city: regex }];
    userFilter.$or = [{ fullName: regex }, { username: regex }, { hometown: regex }, { currentCity: regex }];
  }

  const [communities, posts, events, users] = await Promise.all([
    type === 'all' || type === 'communities'
      ? Community.find(commFilter).sort({ memberCount: -1 }).limit(limit).lean()
      : Promise.resolve([]),
    type === 'all' || type === 'posts'
      ? Post.find(postFilter)
          .sort({ likeCount: -1, createdAt: -1 })
          .limit(limit)
          .populate('author', 'fullName username profileImage')
          .populate('community', 'name slug')
          .lean()
      : Promise.resolve([]),
    type === 'all' || type === 'events'
      ? Event.find(eventFilter)
          .sort({ eventDate: 1 })
          .limit(limit)
          .populate('community', 'name slug')
          .lean()
      : Promise.resolve([]),
    type === 'all' || type === 'users'
      ? User.find(userFilter).limit(limit)
      : Promise.resolve([]),
  ]);

  return {
    query: q,
    communities,
    posts,
    events,
    users: users.map((u) => u.toPublicProfile({ viewerId: viewer?._id })),
    counts: {
      communities: communities.length,
      posts: posts.length,
      events: events.length,
      users: users.length,
    },
  };
}

export async function getDiscoverData(viewer = null) {
  const [trendingCommunities, recentCommunities, popularPosts, upcomingEvents, recommended] =
    await Promise.all([
      Community.find({ isDeleted: false, approvalStatus: COMMUNITY_APPROVAL.APPROVED })
        .sort({ memberCount: -1, postCount: -1 })
        .limit(6)
        .lean(),
      Community.find({ isDeleted: false, approvalStatus: COMMUNITY_APPROVAL.APPROVED })
        .sort({ updatedAt: -1, createdAt: -1 })
        .limit(6)
        .lean(),
      Post.find({ isDeleted: false, moderationStatus: MODERATION_STATUS.ACTIVE })
        .sort({ likeCount: -1, commentCount: -1, createdAt: -1 })
        .limit(6)
        .populate('author', 'fullName username profileImage')
        .populate('community', 'name slug locationName state')
        .lean(),
      Event.find({
        isDeleted: false,
        status: { $in: [EVENT_STATUS.UPCOMING, EVENT_STATUS.ONGOING] },
        eventDate: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      })
        .sort({ eventDate: 1 })
        .limit(6)
        .populate('community', 'name slug locationName state')
        .lean(),
      viewer ? getRecommendedCommunities(viewer, 6) : Promise.resolve([]),
    ]);

  return {
    trendingCommunities,
    recentCommunities,
    popularPosts,
    upcomingEvents,
    recommendedCommunities: recommended,
  };
}

export async function getPublicStats() {
  const [totalUsers, totalCommunities, totalPosts, totalEvents, totalRegistrations, distinctStates] =
    await Promise.all([
      User.countDocuments({ isDeleted: false }),
      Community.countDocuments({ isDeleted: false, approvalStatus: COMMUNITY_APPROVAL.APPROVED }),
      Post.countDocuments({ isDeleted: false, moderationStatus: MODERATION_STATUS.ACTIVE }),
      Event.countDocuments({ isDeleted: false }),
      EventRegistration.countDocuments({ status: 'REGISTERED' }),
      Community.distinct('state', { isDeleted: false, approvalStatus: COMMUNITY_APPROVAL.APPROVED }),
    ]);

  return {
    totalUsers,
    totalCommunities,
    totalPosts,
    totalEvents,
    totalRegistrations,
    statesCovered: distinctStates.length,
  };
}

export async function listCategories(scope = null) {
  const filter = { isActive: true };
  if (scope) filter.scope = scope;
  return Category.find(filter).sort({ updatedAt: -1, createdAt: -1 }).lean();
}

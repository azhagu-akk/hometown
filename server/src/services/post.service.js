import {
  Comment,
  Community,
  CommunityMembership,
  Post,
  PostLike,
  SavedPost,
} from '../models/index.js';
import {
  COMMUNITY_APPROVAL,
  MEMBERSHIP_ROLES,
  MEMBERSHIP_STATUS,
  MODERATION_STATUS,
  NOTIFICATION_TYPES,
  POST_TYPES,
  ROLES,
} from '../constants/enums.js';
import { uploadImageBuffer } from '../config/cloudinary.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { escapeRegex } from '../utils/slugify.js';
import { getUserCommunityRole } from '../middleware/rbac.js';
import { createNotification, notifyMany } from './notification.service.js';
import { emitToCommunity } from '../sockets/index.js';
import { logActivity } from './activityLog.service.js';

async function attachPostFlags(posts, viewerId) {
  if (!viewerId || posts.length === 0) {
    return posts.map((p) => ({ ...p, isLiked: false, isSaved: false }));
  }

  const ids = posts.map((p) => p._id);
  const [likes, saves] = await Promise.all([
    PostLike.find({ user: viewerId, post: { $in: ids } }).select('post').lean(),
    SavedPost.find({ user: viewerId, post: { $in: ids } }).select('post').lean(),
  ]);

  const likeSet = new Set(likes.map((l) => String(l.post)));
  const saveSet = new Set(saves.map((s) => String(s.post)));

  return posts.map((p) => ({
    ...p,
    isLiked: likeSet.has(String(p._id)),
    isSaved: saveSet.has(String(p._id)),
  }));
}

export async function listPosts(query = {}, viewer = null) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const filter = { isDeleted: false, moderationStatus: MODERATION_STATUS.ACTIVE };

  if (query.community) filter.community = query.community;
  if (query.author) filter.author = query.author;
  if (query.postType) filter.postType = query.postType;
  if (query.category) filter.category = new RegExp(`^${escapeRegex(query.category)}$`, 'i');
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ title: regex }, { content: regex }, { tags: regex }];
  }

  // Personal feed: filter to joined communities when scope=feed
  if (query.scope === 'feed' && viewer) {
    const memberships = await CommunityMembership.find({
      user: viewer._id,
      status: MEMBERSHIP_STATUS.APPROVED,
    }).select('community');
    const communityIds = memberships.map((m) => m.community);
    if (communityIds.length > 0 && !query.community) {
      filter.community = { $in: communityIds };
    }
  }

  let sortOption = { isPinned: -1, updatedAt: -1, createdAt: -1 };
  if (query.sort === 'popular') {
    sortOption = { isPinned: -1, likeCount: -1, commentCount: -1, updatedAt: -1, createdAt: -1 };
  }

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .populate('author', 'fullName username profileImage role hometown')
      .populate('community', 'name slug locationName state type visibility')
      .populate({
        path: 'sharedFrom',
        select: 'title content images author community createdAt',
        populate: [
          { path: 'author', select: 'fullName username profileImage' },
          { path: 'community', select: 'name slug' },
        ],
      })
      .lean(),
    Post.countDocuments(filter),
  ]);

  const enriched = await attachPostFlags(posts, viewer?._id);
  return { items: enriched, total, page, limit };
}

export async function listSavedPosts(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const [saves, total] = await Promise.all([
    SavedPost.find({ user: userId })
      .sort({ updatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: 'post',
        match: { isDeleted: false, moderationStatus: MODERATION_STATUS.ACTIVE },
        populate: [
          { path: 'author', select: 'fullName username profileImage role hometown' },
          { path: 'community', select: 'name slug locationName state type' },
        ],
      })
      .lean(),
    SavedPost.countDocuments({ user: userId }),
  ]);

  const posts = saves.map((s) => s.post).filter(Boolean);
  const enriched = await attachPostFlags(posts, userId);
  return { items: enriched, total, page, limit };
}

export async function getPostById(postId, viewer = null) {
  const post = await Post.findOne({ _id: postId, isDeleted: false })
    .populate('author', 'fullName username profileImage role hometown')
    .populate('community', 'name slug locationName state type visibility admins moderators')
    .populate({
      path: 'sharedFrom',
      select: 'title content images author community createdAt',
      populate: [
        { path: 'author', select: 'fullName username profileImage' },
        { path: 'community', select: 'name slug' },
      ],
    })
    .lean();

  if (!post) throw ApiError.notFound('Post not found');

  const isPrivileged =
    viewer &&
    (viewer.role === ROLES.SUPER_ADMIN ||
      viewer.role === ROLES.MODERATOR ||
      String(post.author?._id) === String(viewer._id));

  if (post.moderationStatus !== MODERATION_STATUS.ACTIVE && !isPrivileged) {
    throw ApiError.notFound('Post is currently unavailable');
  }

  const [enriched] = await attachPostFlags([post], viewer?._id);
  return enriched;
}

export async function createPost(body, files, user, req) {
  const community = await Community.findOne({
    _id: body.community,
    isDeleted: false,
    approvalStatus: COMMUNITY_APPROVAL.APPROVED,
  });
  if (!community) {
    throw ApiError.notFound('Approved community not found');
  }

  const commRole = await getUserCommunityRole(user, community._id);
  if (!commRole && user.role !== ROLES.SUPER_ADMIN) {
    throw ApiError.forbidden('Join this community before creating a post');
  }

  if (
    body.postType === POST_TYPES.ANNOUNCEMENT &&
    ![MEMBERSHIP_ROLES.ADMIN, MEMBERSHIP_ROLES.MODERATOR, 'SUPER_ADMIN'].includes(commRole)
  ) {
    throw ApiError.forbidden('Only community admins and moderators can publish announcements');
  }

  const images = [];
  if (Array.isArray(files) && files.length > 0) {
    for (const file of files) {
      const uploaded = await uploadImageBuffer(file.buffer, {
        folder: 'posts',
        mimetype: file.mimetype,
      });
      images.push({ ...uploaded, alt: body.title || 'Community post image' });
    }
  }

  const normalizeTag = (t) => t.trim().replace(/^#+/, '').toLowerCase();
  const tags = Array.isArray(body.tags)
    ? [...new Set(body.tags.map(normalizeTag).filter(Boolean))]
    : typeof body.tags === 'string'
      ? [...new Set(body.tags.split(',').map(normalizeTag).filter(Boolean))]
      : [];

  const post = await Post.create({
    author: user._id,
    community: community._id,
    title: body.title || '',
    content: body.content,
    images,
    postType: body.postType || POST_TYPES.GENERAL,
    category: body.category || 'General',
    tags,
    isPinned: body.postType === POST_TYPES.ANNOUNCEMENT && commRole === MEMBERSHIP_ROLES.ADMIN,
    pinnedAt: body.postType === POST_TYPES.ANNOUNCEMENT && commRole === MEMBERSHIP_ROLES.ADMIN ? new Date() : null,
  });

  await Community.updateOne({ _id: community._id }, { $inc: { postCount: 1 } });

  const populated = await Post.findById(post._id)
    .populate('author', 'fullName username profileImage role hometown')
    .populate('community', 'name slug locationName state type')
    .lean();

  emitToCommunity(community._id, 'post:created', populated);

  if (post.postType === POST_TYPES.ANNOUNCEMENT) {
    const members = await CommunityMembership.find({
      community: community._id,
      status: MEMBERSHIP_STATUS.APPROVED,
    }).select('user');
    await notifyMany({
      recipients: members.map((m) => m.user).slice(0, 100),
      actor: user._id,
      type: NOTIFICATION_TYPES.COMMUNITY_ANNOUNCEMENT,
      title: `Announcement in ${community.name}`,
      message: body.title || body.content.slice(0, 120),
      link: `/communities/${community.slug}`,
      entityType: 'POST',
      entityId: post._id,
    });
  }

  await logActivity({
    actor: user._id,
    action: 'POST_CREATED',
    entityType: 'POST',
    entityId: post._id,
    community: community._id,
    req,
  });

  return { ...populated, isLiked: false, isSaved: false };
}

export async function updatePost(postId, updates, user) {
  const post = await Post.findOne({ _id: postId, isDeleted: false });
  if (!post) throw ApiError.notFound('Post not found');

  const isAuthor = String(post.author) === String(user._id);
  const commRole = await getUserCommunityRole(user, post.community);
  const canEdit = isAuthor || ['SUPER_ADMIN', MEMBERSHIP_ROLES.ADMIN].includes(commRole);

  if (!canEdit) {
    throw ApiError.forbidden('You can only edit your own posts');
  }

  ['title', 'content', 'postType', 'category', 'tags'].forEach((field) => {
    if (updates[field] !== undefined) post[field] = updates[field];
  });
  await post.save();

  return getPostById(post._id, user);
}

export async function deletePost(postId, user, req) {
  const post = await Post.findOne({ _id: postId, isDeleted: false });
  if (!post) throw ApiError.notFound('Post not found');

  const isAuthor = String(post.author) === String(user._id);
  const commRole = await getUserCommunityRole(user, post.community);
  const canDelete =
    isAuthor || ['SUPER_ADMIN', MEMBERSHIP_ROLES.ADMIN, MEMBERSHIP_ROLES.MODERATOR].includes(commRole);

  if (!canDelete) {
    throw ApiError.forbidden('You do not have permission to delete this post');
  }

  post.isDeleted = true;
  post.moderationStatus = MODERATION_STATUS.REMOVED;
  await post.save();

  await Community.updateOne(
    { _id: post.community, postCount: { $gt: 0 } },
    { $inc: { postCount: -1 } }
  );

  await logActivity({
    actor: user._id,
    action: 'POST_DELETED',
    entityType: 'POST',
    entityId: post._id,
    community: post.community,
    req,
  });

  return { deleted: true };
}

export async function togglePostLike(postId, user) {
  const post = await Post.findOne({ _id: postId, isDeleted: false });
  if (!post) throw ApiError.notFound('Post not found');

  const existing = await PostLike.findOne({ post: post._id, user: user._id });
  let liked = false;

  if (existing) {
    await PostLike.deleteOne({ _id: existing._id });
    const updated = await Post.findOneAndUpdate(
      { _id: post._id, likeCount: { $gt: 0 } },
      { $inc: { likeCount: -1 } },
      { new: true }
    );
    return { liked: false, likeCount: updated?.likeCount ?? 0 };
  }

  try {
    await PostLike.create({ post: post._id, user: user._id });
    liked = true;
  } catch (err) {
    if (err.code === 11000) {
      return { liked: true, likeCount: post.likeCount };
    }
    throw err;
  }

  const updated = await Post.findByIdAndUpdate(
    post._id,
    { $inc: { likeCount: 1 } },
    { new: true }
  );

  await createNotification({
    recipient: post.author,
    actor: user._id,
    type: NOTIFICATION_TYPES.POST_LIKE,
    title: 'New like on your post',
    message: `${user.fullName} liked your post${post.title ? ` "${post.title}"` : ''}.`,
    link: `/posts/${post._id}`,
    entityType: 'POST',
    entityId: post._id,
  });

  return { liked, likeCount: updated.likeCount };
}

export async function toggleSavePost(postId, user) {
  const post = await Post.findOne({ _id: postId, isDeleted: false });
  if (!post) throw ApiError.notFound('Post not found');

  const existing = await SavedPost.findOne({ post: post._id, user: user._id });
  if (existing) {
    await SavedPost.deleteOne({ _id: existing._id });
    await Post.updateOne({ _id: post._id, saveCount: { $gt: 0 } }, { $inc: { saveCount: -1 } });
    return { saved: false };
  }

  await SavedPost.create({ post: post._id, user: user._id });
  await Post.updateOne({ _id: post._id }, { $inc: { saveCount: 1 } });
  return { saved: true };
}

export async function sharePost(postId, { community, note }, user) {
  const original = await Post.findOne({
    _id: postId,
    isDeleted: false,
    moderationStatus: MODERATION_STATUS.ACTIVE,
  });
  if (!original) throw ApiError.notFound('Post not found');

  const targetCommunityId = community || original.community;
  const targetComm = await Community.findOne({
    _id: targetCommunityId,
    isDeleted: false,
    approvalStatus: COMMUNITY_APPROVAL.APPROVED,
  });
  if (!targetComm) throw ApiError.notFound('Target community not found');

  const sharedPost = await Post.create({
    author: user._id,
    community: targetComm._id,
    title: original.title ? `Shared: ${original.title}` : '',
    content: note || original.content.slice(0, 280),
    postType: original.postType,
    category: original.category,
    sharedFrom: original._id,
  });

  await Promise.all([
    Post.updateOne({ _id: original._id }, { $inc: { shareCount: 1 } }),
    Community.updateOne({ _id: targetComm._id }, { $inc: { postCount: 1 } }),
  ]);

  return getPostById(sharedPost._id, user);
}

export async function togglePinPost(postId, user) {
  const post = await Post.findOne({ _id: postId, isDeleted: false });
  if (!post) throw ApiError.notFound('Post not found');

  const commRole = await getUserCommunityRole(user, post.community);
  if (!['SUPER_ADMIN', MEMBERSHIP_ROLES.ADMIN, MEMBERSHIP_ROLES.MODERATOR].includes(commRole)) {
    throw ApiError.forbidden('Only community admins or moderators can pin posts');
  }

  post.isPinned = !post.isPinned;
  post.pinnedAt = post.isPinned ? new Date() : null;
  post.pinnedBy = post.isPinned ? user._id : null;
  await post.save();

  return { isPinned: post.isPinned, postId: post._id };
}

export async function moderatePost(postId, { moderationStatus, moderationNote }, user, req) {
  const post = await Post.findOne({ _id: postId, isDeleted: false });
  if (!post) throw ApiError.notFound('Post not found');

  const commRole = await getUserCommunityRole(user, post.community);
  const canModerate =
    user.role === ROLES.SUPER_ADMIN ||
    user.role === ROLES.MODERATOR ||
    [MEMBERSHIP_ROLES.ADMIN, MEMBERSHIP_ROLES.MODERATOR].includes(commRole);

  if (!canModerate) {
    throw ApiError.forbidden('Insufficient moderation permissions');
  }

  post.moderationStatus = moderationStatus;
  post.moderationNote = moderationNote || '';
  post.moderatedBy = user._id;
  post.moderatedAt = new Date();
  await post.save();

  await createNotification({
    recipient: post.author,
    actor: user._id,
    type: NOTIFICATION_TYPES.MODERATOR_ACTION,
    title: 'Moderation update on your post',
    message: `Your post status was updated to ${moderationStatus}.${moderationNote ? ` Note: ${moderationNote}` : ''}`,
    link: `/posts/${post._id}`,
    entityType: 'POST',
    entityId: post._id,
  });

  await logActivity({
    actor: user._id,
    action: 'POST_MODERATED',
    entityType: 'POST',
    entityId: post._id,
    community: post.community,
    details: { moderationStatus, moderationNote },
    req,
  });

  return post;
}

export async function listPostComments(postId, query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });

  const [topLevel, total] = await Promise.all([
    Comment.find({
      post: postId,
      parentComment: null,
      isDeleted: false,
      moderationStatus: MODERATION_STATUS.ACTIVE,
    })
      .sort({ updatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'fullName username profileImage role')
      .lean(),
    Comment.countDocuments({
      post: postId,
      parentComment: null,
      isDeleted: false,
      moderationStatus: MODERATION_STATUS.ACTIVE,
    }),
  ]);

  const parentIds = topLevel.map((c) => c._id);
  const replies = parentIds.length
    ? await Comment.find({
        parentComment: { $in: parentIds },
        isDeleted: false,
        moderationStatus: MODERATION_STATUS.ACTIVE,
      })
        .sort({ createdAt: 1 })
        .populate('author', 'fullName username profileImage role')
        .lean()
    : [];

  const repliesByParent = new Map();
  for (const r of replies) {
    const key = String(r.parentComment);
    if (!repliesByParent.has(key)) repliesByParent.set(key, []);
    repliesByParent.get(key).push(r);
  }

  const items = topLevel.map((c) => ({
    ...c,
    replies: repliesByParent.get(String(c._id)) || [],
  }));

  return { items, total, page, limit };
}

export async function createComment(postId, { content, parentComment }, user) {
  const post = await Post.findOne({
    _id: postId,
    isDeleted: false,
    moderationStatus: MODERATION_STATUS.ACTIVE,
  });
  if (!post) throw ApiError.notFound('Post not found');

  let parentDoc = null;
  if (parentComment) {
    parentDoc = await Comment.findOne({ _id: parentComment, post: post._id, isDeleted: false });
    if (!parentDoc) throw ApiError.notFound('Parent comment not found');
  }

  const comment = await Comment.create({
    post: post._id,
    community: post.community,
    author: user._id,
    parentComment: parentDoc ? parentDoc._id : null,
    content,
  });

  await Post.updateOne({ _id: post._id }, { $inc: { commentCount: 1 } });
  if (parentDoc) {
    await Comment.updateOne({ _id: parentDoc._id }, { $inc: { replyCount: 1 } });
    await createNotification({
      recipient: parentDoc.author,
      actor: user._id,
      type: NOTIFICATION_TYPES.COMMENT_REPLY,
      title: 'New reply to your comment',
      message: `${user.fullName} replied: "${content.slice(0, 90)}"`,
      link: `/posts/${post._id}`,
      entityType: 'POST',
      entityId: post._id,
    });
  } else {
    await createNotification({
      recipient: post.author,
      actor: user._id,
      type: NOTIFICATION_TYPES.NEW_COMMENT,
      title: 'New comment on your post',
      message: `${user.fullName} commented: "${content.slice(0, 90)}"`,
      link: `/posts/${post._id}`,
      entityType: 'POST',
      entityId: post._id,
    });
  }

  return Comment.findById(comment._id)
    .populate('author', 'fullName username profileImage role')
    .lean();
}

export async function updateComment(commentId, { content }, user) {
  const comment = await Comment.findOne({ _id: commentId, isDeleted: false });
  if (!comment) throw ApiError.notFound('Comment not found');

  if (String(comment.author) !== String(user._id) && user.role !== ROLES.SUPER_ADMIN) {
    throw ApiError.forbidden('You can only edit your own comments');
  }

  comment.content = content;
  await comment.save();
  return comment;
}

export async function deleteComment(commentId, user) {
  const comment = await Comment.findOne({ _id: commentId, isDeleted: false });
  if (!comment) throw ApiError.notFound('Comment not found');

  const commRole = await getUserCommunityRole(user, comment.community);
  const canDelete =
    String(comment.author) === String(user._id) ||
    ['SUPER_ADMIN', MEMBERSHIP_ROLES.ADMIN, MEMBERSHIP_ROLES.MODERATOR].includes(commRole);

  if (!canDelete) {
    throw ApiError.forbidden('Insufficient permissions to delete this comment');
  }

  comment.isDeleted = true;
  comment.moderationStatus = MODERATION_STATUS.REMOVED;
  await comment.save();

  await Post.updateOne(
    { _id: comment.post, commentCount: { $gt: 0 } },
    { $inc: { commentCount: -1 } }
  );

  return { deleted: true };
}

export async function moderateComment(commentId, { moderationStatus, moderationNote }, user) {
  const comment = await Comment.findOne({ _id: commentId, isDeleted: false });
  if (!comment) throw ApiError.notFound('Comment not found');

  const commRole = await getUserCommunityRole(user, comment.community);
  const canModerate =
    user.role === ROLES.SUPER_ADMIN ||
    user.role === ROLES.MODERATOR ||
    [MEMBERSHIP_ROLES.ADMIN, MEMBERSHIP_ROLES.MODERATOR].includes(commRole);
  if (!canModerate) {
    throw ApiError.forbidden('Insufficient moderation permissions');
  }

  comment.moderationStatus = moderationStatus;
  comment.moderationNote = moderationNote || '';
  comment.moderatedBy = user._id;
  await comment.save();
  return comment;
}

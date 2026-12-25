import {
  Comment,
  Community,
  Event,
  Post,
  Report,
  User,
} from '../models/index.js';
import {
  ACCOUNT_STATUS,
  MODERATION_STATUS,
  NOTIFICATION_TYPES,
  REPORT_ENTITY_TYPES,
  REPORT_STATUS,
  ROLES,
} from '../constants/enums.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { createNotification } from './notification.service.js';
import { logActivity } from './activityLog.service.js';

export async function createReport(data, reporter, req) {
  let communityId = data.community || null;

  if (data.entityType === REPORT_ENTITY_TYPES.POST) {
    const post = await Post.findById(data.entityId).select('community');
    if (!post) throw ApiError.notFound('Reported post not found');
    communityId = post.community;
  } else if (data.entityType === REPORT_ENTITY_TYPES.COMMENT) {
    const comment = await Comment.findById(data.entityId).select('community');
    if (!comment) throw ApiError.notFound('Reported comment not found');
    communityId = comment.community;
  } else if (data.entityType === REPORT_ENTITY_TYPES.COMMUNITY) {
    const comm = await Community.findById(data.entityId).select('_id');
    if (!comm) throw ApiError.notFound('Reported community not found');
    communityId = comm._id;
  } else if (data.entityType === REPORT_ENTITY_TYPES.EVENT) {
    const event = await Event.findById(data.entityId).select('community');
    if (!event) throw ApiError.notFound('Reported event not found');
    communityId = event.community;
  } else if (data.entityType === REPORT_ENTITY_TYPES.USER) {
    const targetUser = await User.findById(data.entityId).select('_id');
    if (!targetUser) throw ApiError.notFound('Reported user not found');
  }

  const existing = await Report.findOne({
    reporter: reporter._id,
    entityType: data.entityType,
    entityId: data.entityId,
    status: { $in: [REPORT_STATUS.PENDING, REPORT_STATUS.UNDER_REVIEW] },
  });
  if (existing) {
    throw ApiError.conflict('You already have an active report for this item');
  }

  const report = await Report.create({
    reporter: reporter._id,
    community: communityId,
    entityType: data.entityType,
    entityId: data.entityId,
    reason: data.reason,
    description: data.description || '',
    evidence: data.evidence || [],
    status: REPORT_STATUS.PENDING,
  });

  await logActivity({
    actor: reporter._id,
    action: 'REPORT_CREATED',
    entityType: 'REPORT',
    entityId: report._id,
    community: communityId,
    details: { targetType: data.entityType, reason: data.reason },
    req,
  });

  return report;
}

export async function listReports(query = {}, viewer) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.reason) filter.reason = query.reason;
  if (query.entityType) filter.entityType = query.entityType;
  if (query.community) filter.community = query.community;

  // Community admins only see reports for their assigned communities
  if (viewer.role === ROLES.COMMUNITY_ADMIN) {
    const managed = await Community.find({ admins: viewer._id }).select('_id');
    filter.community = { $in: managed.map((c) => c._id) };
  }

  const [items, total] = await Promise.all([
    Report.find(filter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('reporter', 'fullName username profileImage')
      .populate('community', 'name slug')
      .populate('assignedModerator', 'fullName username')
      .populate('resolvedBy', 'fullName username')
      .lean(),
    Report.countDocuments(filter),
  ]);

  return { items, total, page, limit };
}

export async function getReportById(reportId) {
  const report = await Report.findById(reportId)
    .populate('reporter', 'fullName username profileImage email')
    .populate('community', 'name slug')
    .populate('assignedModerator', 'fullName username')
    .populate('resolvedBy', 'fullName username')
    .lean();
  if (!report) throw ApiError.notFound('Report not found');

  let targetPreview = null;
  if (report.entityType === REPORT_ENTITY_TYPES.POST) {
    targetPreview = await Post.findById(report.entityId).select('title content moderationStatus author').populate('author', 'fullName username').lean();
  } else if (report.entityType === REPORT_ENTITY_TYPES.COMMENT) {
    targetPreview = await Comment.findById(report.entityId).select('content moderationStatus author').populate('author', 'fullName username').lean();
  } else if (report.entityType === REPORT_ENTITY_TYPES.USER) {
    targetPreview = await User.findById(report.entityId).select('fullName username accountStatus warningCount').lean();
  } else if (report.entityType === REPORT_ENTITY_TYPES.COMMUNITY) {
    targetPreview = await Community.findById(report.entityId).select('name slug approvalStatus').lean();
  } else if (report.entityType === REPORT_ENTITY_TYPES.EVENT) {
    targetPreview = await Event.findById(report.entityId).select('title status eventDate').lean();
  }

  return { ...report, targetPreview };
}

export async function resolveReport(reportId, updates, actor, req) {
  const report = await Report.findById(reportId);
  if (!report) throw ApiError.notFound('Report not found');

  // Verify community admin scope
  if (actor.role === ROLES.COMMUNITY_ADMIN && report.community) {
    const isAssigned = await Community.exists({ _id: report.community, admins: actor._id });
    if (!isAssigned) {
      throw ApiError.forbidden('You can only manage reports for your assigned communities');
    }
  }

  const action = updates.actionTaken || 'NONE';

  // Apply non-destructive moderation actions
  if (action === 'HIDE_CONTENT') {
    if (report.entityType === REPORT_ENTITY_TYPES.POST) {
      await Post.updateOne(
        { _id: report.entityId },
        { $set: { moderationStatus: MODERATION_STATUS.HIDDEN, moderationNote: updates.resolutionNotes, moderatedBy: actor._id, moderatedAt: new Date() } }
      );
    } else if (report.entityType === REPORT_ENTITY_TYPES.COMMENT) {
      await Comment.updateOne(
        { _id: report.entityId },
        { $set: { moderationStatus: MODERATION_STATUS.HIDDEN, moderationNote: updates.resolutionNotes, moderatedBy: actor._id } }
      );
    }
  } else if (action === 'RESTORE_CONTENT') {
    if (report.entityType === REPORT_ENTITY_TYPES.POST) {
      await Post.updateOne(
        { _id: report.entityId },
        { $set: { moderationStatus: MODERATION_STATUS.ACTIVE, moderationNote: updates.resolutionNotes, moderatedBy: actor._id, moderatedAt: new Date() } }
      );
    } else if (report.entityType === REPORT_ENTITY_TYPES.COMMENT) {
      await Comment.updateOne(
        { _id: report.entityId },
        { $set: { moderationStatus: MODERATION_STATUS.ACTIVE, moderationNote: updates.resolutionNotes, moderatedBy: actor._id } }
      );
    }
  } else if (action === 'WARN_USER') {
    let targetUserId = null;
    if (report.entityType === REPORT_ENTITY_TYPES.USER) targetUserId = report.entityId;
    if (report.entityType === REPORT_ENTITY_TYPES.POST) {
      const p = await Post.findById(report.entityId).select('author');
      targetUserId = p?.author;
    }
    if (report.entityType === REPORT_ENTITY_TYPES.COMMENT) {
      const c = await Comment.findById(report.entityId).select('author');
      targetUserId = c?.author;
    }
    if (targetUserId) {
      await User.updateOne({ _id: targetUserId }, { $inc: { warningCount: 1 } });
      await createNotification({
        recipient: targetUserId,
        actor: actor._id,
        type: NOTIFICATION_TYPES.MODERATOR_ACTION,
        title: 'Community Guidelines Warning',
        message: updates.resolutionNotes || 'A moderator issued a warning regarding your recent content.',
        link: '/notifications',
      });
    }
  } else if (action === 'SUSPEND_USER') {
    if (actor.role !== ROLES.SUPER_ADMIN) {
      throw ApiError.forbidden('Only Super Admins can suspend accounts');
    }
    let targetUserId = report.entityType === REPORT_ENTITY_TYPES.USER ? report.entityId : null;
    if (!targetUserId && report.entityType === REPORT_ENTITY_TYPES.POST) {
      const p = await Post.findById(report.entityId).select('author');
      targetUserId = p?.author;
    }
    if (targetUserId) {
      await User.updateOne({ _id: targetUserId }, { $set: { accountStatus: ACCOUNT_STATUS.SUSPENDED, refreshTokens: [] } });
    }
  }

  report.status = updates.status;
  report.actionTaken = action;
  report.resolutionNotes = updates.resolutionNotes || report.resolutionNotes;
  report.assignedModerator = actor._id;

  if ([REPORT_STATUS.RESOLVED, REPORT_STATUS.DISMISSED].includes(updates.status)) {
    report.resolvedBy = actor._id;
    report.resolvedAt = new Date();
  }

  await report.save();

  await createNotification({
    recipient: report.reporter,
    actor: actor._id,
    type: NOTIFICATION_TYPES.REPORT_UPDATE,
    title: 'Your report has been updated',
    message: `Status: ${report.status.replace('_', ' ')}. ${updates.resolutionNotes || ''}`,
    link: '/notifications',
    entityType: 'REPORT',
    entityId: report._id,
  });

  await logActivity({
    actor: actor._id,
    action: 'REPORT_UPDATED',
    entityType: 'REPORT',
    entityId: report._id,
    community: report.community,
    details: { status: report.status, actionTaken: action },
    req,
  });

  return report;
}

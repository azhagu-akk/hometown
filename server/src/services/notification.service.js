import { Notification, User } from '../models/index.js';
import { NOTIFICATION_TYPES, ROLES } from '../constants/enums.js';
import { env } from '../config/env.js';
import { emitToUser } from '../sockets/index.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { buildEmailTemplate, sendEmail } from '../utils/email.js';

const BASE_USER_TYPES = [
  NOTIFICATION_TYPES.NEW_POST,
  NOTIFICATION_TYPES.NEW_COMMENT,
  NOTIFICATION_TYPES.COMMENT_REPLY,
  NOTIFICATION_TYPES.POST_LIKE,
  NOTIFICATION_TYPES.MEMBERSHIP_APPROVED,
  NOTIFICATION_TYPES.MEMBERSHIP_REJECTED,
  NOTIFICATION_TYPES.COMMUNITY_ANNOUNCEMENT,
  NOTIFICATION_TYPES.COMMUNITY_APPROVED,
  NOTIFICATION_TYPES.COMMUNITY_REJECTED,
  NOTIFICATION_TYPES.UPCOMING_EVENT,
  NOTIFICATION_TYPES.EVENT_REGISTRATION,
  NOTIFICATION_TYPES.COMMUNITY_INVITATION,
  NOTIFICATION_TYPES.MODERATOR_ACTION,
  NOTIFICATION_TYPES.REPORT_UPDATE,
];

export const ROLE_NOTIFICATION_TYPES = Object.freeze({
  [ROLES.USER]: BASE_USER_TYPES,
  [ROLES.MODERATOR]: [...BASE_USER_TYPES],
  [ROLES.COMMUNITY_ADMIN]: [...BASE_USER_TYPES, NOTIFICATION_TYPES.MEMBERSHIP_REQUEST],
  [ROLES.SUPER_ADMIN]: Object.values(NOTIFICATION_TYPES),
});

export function getAllowedNotificationTypes(role = ROLES.USER) {
  return ROLE_NOTIFICATION_TYPES[role] || BASE_USER_TYPES;
}

const TYPE_TO_PREF = {
  [NOTIFICATION_TYPES.NEW_POST]: 'newPosts',
  [NOTIFICATION_TYPES.NEW_COMMENT]: 'comments',
  [NOTIFICATION_TYPES.COMMENT_REPLY]: 'comments',
  [NOTIFICATION_TYPES.POST_LIKE]: 'likes',
  [NOTIFICATION_TYPES.UPCOMING_EVENT]: 'events',
  [NOTIFICATION_TYPES.EVENT_REGISTRATION]: 'events',
  [NOTIFICATION_TYPES.COMMUNITY_ANNOUNCEMENT]: 'announcements',
  [NOTIFICATION_TYPES.MEMBERSHIP_APPROVED]: 'memberships',
  [NOTIFICATION_TYPES.MEMBERSHIP_REJECTED]: 'memberships',
  [NOTIFICATION_TYPES.MEMBERSHIP_REQUEST]: 'memberships',
  [NOTIFICATION_TYPES.COMMUNITY_INVITATION]: 'memberships',
};

export async function createNotification({
  recipient,
  actor = null,
  type,
  title,
  message,
  link = '/notifications',
  entityType = '',
  entityId = null,
}) {
  if (!recipient) return null;
  if (actor && String(recipient) === String(actor)) return null;

  const user = await User.findById(recipient).select('fullName email role notificationPreferences isDeleted');
  if (!user || user.isDeleted) return null;

  // Enforce role-based notification visibility before storing or sending
  const allowedTypes = getAllowedNotificationTypes(user.role);
  if (!allowedTypes.includes(type)) return null;

  const prefKey = TYPE_TO_PREF[type];
  if (prefKey && user.notificationPreferences?.[prefKey] === false) return null;

  let populated = null;
  if (user.notificationPreferences?.inApp !== false) {
    const notification = await Notification.create({
      recipient,
      actor,
      type,
      title,
      message,
      link,
      entityType,
      entityId,
    });

    populated = await Notification.findById(notification._id)
      .populate('actor', 'fullName username profileImage')
      .lean();

    emitToUser(recipient, 'notification:new', populated);

    const unreadCount = await Notification.countDocuments({
      recipient,
      isRead: false,
      type: { $in: allowedTypes },
    });
    emitToUser(recipient, 'notification:unreadCount', { count: unreadCount });
  }

  // Fire-and-forget branded email notification when user has email alerts enabled
  if (user.notificationPreferences?.email !== false && user.email) {
    const actionUrl = `${env.CLIENT_URL.replace(/\/+$/, '')}${link.startsWith('/') ? link : `/${link}`}`;
    sendEmail({
      to: user.email,
      toName: user.fullName,
      subject: `[Hometown Hub] ${title}`,
      text: `Hi ${user.fullName},\n\n${message}\n\nView it on Hometown Hub: ${actionUrl}`,
      html: buildEmailTemplate({
        title,
        greeting: `Hi ${user.fullName}`,
        message,
        actionLabel: 'Open on Hometown Hub',
        actionUrl,
      }),
    }).catch(() => {});
  }

  return populated;
}

export async function notifyMany({ recipients = [], ...payload }) {
  const uniqueIds = [...new Set(recipients.map(String))].filter(
    (id) => !payload.actor || id !== String(payload.actor)
  );
  const results = await Promise.allSettled(
    uniqueIds.map((recipient) => createNotification({ recipient, ...payload }))
  );
  return results.filter((r) => r.status === 'fulfilled' && r.value).map((r) => r.value);
}

export async function getUnreadNotificationCount(userId, role = ROLES.USER) {
  const allowedTypes = getAllowedNotificationTypes(role);
  return Notification.countDocuments({
    recipient: userId,
    isRead: false,
    type: { $in: allowedTypes },
  });
}

export async function listNotifications(userId, query = {}, role = ROLES.USER) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const allowedTypes = getAllowedNotificationTypes(role);
  const filter = {
    recipient: userId,
    type:
      query.type && allowedTypes.includes(query.type)
        ? query.type
        : { $in: allowedTypes },
  };
  if (query.unreadOnly === 'true') {
    filter.isRead = false;
  }

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('actor', 'fullName username profileImage')
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({
      recipient: userId,
      isRead: false,
      type: { $in: allowedTypes },
    }),
  ]);

  return { items, total, page, limit, unreadCount, allowedTypes };
}

export async function markNotificationRead(userId, notificationId, role = ROLES.USER) {
  const allowedTypes = getAllowedNotificationTypes(role);
  const notif = await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId, type: { $in: allowedTypes } },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  );
  if (!notif) {
    throw ApiError.notFound('Notification not found');
  }
  const unreadCount = await getUnreadNotificationCount(userId, role);
  emitToUser(userId, 'notification:unreadCount', { count: unreadCount });
  return { notification: notif, unreadCount };
}

export async function markAllNotificationsRead(userId, role = ROLES.USER) {
  const allowedTypes = getAllowedNotificationTypes(role);
  await Notification.updateMany(
    { recipient: userId, isRead: false, type: { $in: allowedTypes } },
    { $set: { isRead: true, readAt: new Date() } }
  );
  const unreadCount = await getUnreadNotificationCount(userId, role);
  emitToUser(userId, 'notification:unreadCount', { count: unreadCount });
  return { unreadCount };
}

export async function deleteNotification(userId, notificationId, role = ROLES.USER) {
  const allowedTypes = getAllowedNotificationTypes(role);
  const deleted = await Notification.findOneAndDelete({
    _id: notificationId,
    recipient: userId,
    type: { $in: allowedTypes },
  });
  if (!deleted) {
    throw ApiError.notFound('Notification not found');
  }
  const unreadCount = await getUnreadNotificationCount(userId, role);
  emitToUser(userId, 'notification:unreadCount', { count: unreadCount });
  return { deleted: true, unreadCount };
}

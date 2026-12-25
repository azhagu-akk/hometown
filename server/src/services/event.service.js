import {
  Community,
  Event,
  EventRegistration,
} from '../models/index.js';
import {
  COMMUNITY_APPROVAL,
  EVENT_STATUS,
  MEMBERSHIP_ROLES,
  NOTIFICATION_TYPES,
  REGISTRATION_STATUS,
  ROLES,
} from '../constants/enums.js';
import { uploadImageBuffer } from '../config/cloudinary.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { escapeRegex } from '../utils/slugify.js';
import { runWithOptionalTransaction } from '../utils/transaction.js';
import { getUserCommunityRole } from '../middleware/rbac.js';
import { createNotification } from './notification.service.js';
import { logActivity } from './activityLog.service.js';

export async function listEvents(query = {}, viewer = null) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const filter = { isDeleted: false };

  if (query.community) filter.community = query.community;
  if (query.category) filter.category = query.category;
  if (query.city) filter.city = new RegExp(escapeRegex(query.city.trim()), 'i');
  if (query.state) filter.state = new RegExp(escapeRegex(query.state.trim()), 'i');
  if (query.status) filter.status = query.status;

  if (query.timeframe === 'upcoming') {
    filter.eventDate = { $gte: new Date(new Date().setHours(0, 0, 0, 0)) };
    filter.status = { $in: [EVENT_STATUS.UPCOMING, EVENT_STATUS.ONGOING] };
  } else if (query.timeframe === 'past') {
    filter.$or = [
      { eventDate: { $lt: new Date() } },
      { status: { $in: [EVENT_STATUS.COMPLETED, EVENT_STATUS.CANCELLED] } },
    ];
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    const searchCond = {
      $or: [{ title: regex }, { description: regex }, { venue: regex }, { city: regex }],
    };
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, searchCond];
      delete filter.$or;
    } else {
      Object.assign(filter, searchCond);
    }
  }

  let sortOption = { updatedAt: -1, createdAt: -1 };
  if (query.sort === 'soonest') sortOption = { eventDate: 1 };
  if (query.sort === 'latest_date') sortOption = { eventDate: -1 };

  const [events, total] = await Promise.all([
    Event.find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .populate('community', 'name slug locationName state')
      .populate('organizer', 'fullName username profileImage')
      .lean(),
    Event.countDocuments(filter),
  ]);

  let regSet = new Set();
  if (viewer && events.length) {
    const regs = await EventRegistration.find({
      user: viewer._id,
      event: { $in: events.map((e) => e._id) },
      status: REGISTRATION_STATUS.REGISTERED,
    })
      .select('event')
      .lean();
    regSet = new Set(regs.map((r) => String(r.event)));
  }

  const items = events.map((e) => ({
    ...e,
    isRegistered: regSet.has(String(e._id)),
    spotsLeft: Math.max(0, e.maxParticipants - e.participantCount),
  }));

  return { items, total, page, limit };
}

export async function listMyEvents(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });

  if (query.type === 'organized') {
    const [events, total] = await Promise.all([
      Event.find({ organizer: userId, isDeleted: false })
        .sort({ updatedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('community', 'name slug locationName state')
        .lean(),
      Event.countDocuments({ organizer: userId, isDeleted: false }),
    ]);
    return { items: events.map((e) => ({ ...e, isOrganizer: true })), total, page, limit };
  }

  const [regs, total] = await Promise.all([
    EventRegistration.find({ user: userId, status: REGISTRATION_STATUS.REGISTERED })
      .sort({ updatedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: 'event',
        match: { isDeleted: false },
        populate: [
          { path: 'community', select: 'name slug locationName state' },
          { path: 'organizer', select: 'fullName username profileImage' },
        ],
      })
      .lean(),
    EventRegistration.countDocuments({ user: userId, status: REGISTRATION_STATUS.REGISTERED }),
  ]);

  const items = regs
    .map((r) => r.event)
    .filter(Boolean)
    .map((e) => ({
      ...e,
      isRegistered: true,
      spotsLeft: Math.max(0, e.maxParticipants - e.participantCount),
    }));

  return { items, total, page, limit };
}

export async function getEventById(eventId, viewer = null) {
  const event = await Event.findOne({ _id: eventId, isDeleted: false })
    .populate('community', 'name slug locationName district state visibility admins moderators')
    .populate('organizer', 'fullName username profileImage hometown role')
    .lean();

  if (!event) throw ApiError.notFound('Event not found');

  let myRegistration = null;
  if (viewer) {
    myRegistration = await EventRegistration.findOne({
      event: event._id,
      user: viewer._id,
    })
      .select('status registeredAt cancelledAt')
      .lean();
  }

  return {
    ...event,
    isRegistered: myRegistration?.status === REGISTRATION_STATUS.REGISTERED,
    myRegistration,
    spotsLeft: Math.max(0, event.maxParticipants - event.participantCount),
  };
}

export async function createEvent(data, file, user, req) {
  const community = await Community.findOne({
    _id: data.community,
    isDeleted: false,
    approvalStatus: COMMUNITY_APPROVAL.APPROVED,
  });
  if (!community) {
    throw ApiError.notFound('Approved community not found');
  }

  const commRole = await getUserCommunityRole(user, community._id);
  if (!commRole && user.role !== ROLES.SUPER_ADMIN) {
    throw ApiError.forbidden('Join this community before creating an event');
  }

  if (data.registrationDeadline && new Date(data.registrationDeadline) > new Date(data.eventDate)) {
    throw ApiError.badRequest('Registration deadline cannot be after the event date');
  }

  let bannerImage = { url: '', publicId: '' };
  if (file) {
    bannerImage = await uploadImageBuffer(file.buffer, {
      folder: 'events',
      mimetype: file.mimetype,
    });
  }

  const event = await Event.create({
    ...data,
    state: data.state || community.state,
    bannerImage,
    community: community._id,
    organizer: user._id,
    participantCount: 0,
    status: EVENT_STATUS.UPCOMING,
  });

  await Community.updateOne({ _id: community._id }, { $inc: { eventCount: 1 } });

  await logActivity({
    actor: user._id,
    action: 'EVENT_CREATED',
    entityType: 'EVENT',
    entityId: event._id,
    community: community._id,
    req,
  });

  return getEventById(event._id, user);
}

export async function updateEvent(eventId, updates, user, req) {
  const event = await Event.findOne({ _id: eventId, isDeleted: false });
  if (!event) throw ApiError.notFound('Event not found');

  const isOrganizer = String(event.organizer) === String(user._id);
  const commRole = await getUserCommunityRole(user, event.community);
  const canEdit = isOrganizer || ['SUPER_ADMIN', MEMBERSHIP_ROLES.ADMIN].includes(commRole);
  if (!canEdit) {
    throw ApiError.forbidden('Only the organizer or community admin can update this event');
  }

  if (updates.maxParticipants !== undefined && updates.maxParticipants < event.participantCount) {
    throw ApiError.badRequest(
      `Maximum participants cannot be less than current registrations (${event.participantCount})`
    );
  }

  Object.assign(event, updates);
  await event.save();

  await logActivity({
    actor: user._id,
    action: 'EVENT_UPDATED',
    entityType: 'EVENT',
    entityId: event._id,
    community: event.community,
    details: { status: event.status },
    req,
  });

  return getEventById(event._id, user);
}

export async function deleteEvent(eventId, user, req) {
  const event = await Event.findOne({ _id: eventId, isDeleted: false });
  if (!event) throw ApiError.notFound('Event not found');

  const isOrganizer = String(event.organizer) === String(user._id);
  const commRole = await getUserCommunityRole(user, event.community);
  if (!isOrganizer && !['SUPER_ADMIN', MEMBERSHIP_ROLES.ADMIN].includes(commRole)) {
    throw ApiError.forbidden('Insufficient permissions to delete this event');
  }

  event.isDeleted = true;
  event.status = EVENT_STATUS.CANCELLED;
  await event.save();

  await Community.updateOne(
    { _id: event.community, eventCount: { $gt: 0 } },
    { $inc: { eventCount: -1 } }
  );

  await logActivity({
    actor: user._id,
    action: 'EVENT_DELETED',
    entityType: 'EVENT',
    entityId: event._id,
    community: event.community,
    req,
  });

  return { deleted: true };
}

/**
 * Atomic, race-condition-safe event registration.
 * Prevents duplicate registrations and overbooking under concurrent requests.
 */
export async function registerForEvent(eventId, user) {
  return runWithOptionalTransaction(async (session) => {
    const opts = session ? { session } : {};
    const event = await Event.findOne({ _id: eventId, isDeleted: false }, null, opts);
    if (!event) throw ApiError.notFound('Event not found');

    if (event.status !== EVENT_STATUS.UPCOMING && event.status !== EVENT_STATUS.ONGOING) {
      throw ApiError.badRequest(`Registration is closed because this event is ${event.status.toLowerCase()}`);
    }

    if (event.registrationDeadline && new Date() > new Date(event.registrationDeadline)) {
      throw ApiError.badRequest('Registration deadline for this event has passed');
    }

    const existingReg = await EventRegistration.findOne({ event: event._id, user: user._id }, null, opts);
    if (existingReg?.status === REGISTRATION_STATUS.REGISTERED) {
      throw ApiError.conflict('You are already registered for this event');
    }

    // Atomic conditional increment ensures participantCount never exceeds maxParticipants
    const reserved = await Event.findOneAndUpdate(
      {
        _id: event._id,
        isDeleted: false,
        status: { $in: [EVENT_STATUS.UPCOMING, EVENT_STATUS.ONGOING] },
        $expr: { $lt: ['$participantCount', '$maxParticipants'] },
      },
      { $inc: { participantCount: 1 } },
      { new: true, ...opts }
    );

    if (!reserved) {
      throw ApiError.conflict('This event has reached maximum capacity');
    }

    let registration;
    try {
      if (existingReg) {
        existingReg.status = REGISTRATION_STATUS.REGISTERED;
        existingReg.registeredAt = new Date();
        existingReg.cancelledAt = null;
        registration = await existingReg.save(opts);
      } else {
        const created = await EventRegistration.create(
          [
            {
              event: event._id,
              user: user._id,
              status: REGISTRATION_STATUS.REGISTERED,
              registeredAt: new Date(),
            },
          ],
          opts
        );
        registration = created[0];
      }
    } catch (err) {
      // Compensate atomically if standalone (no transaction rollback)
      if (!session) {
        await Event.updateOne(
          { _id: event._id, participantCount: { $gt: 0 } },
          { $inc: { participantCount: -1 } }
        );
      }
      if (err.code === 11000) {
        throw ApiError.conflict('You are already registered for this event');
      }
      throw err;
    }

    await createNotification({
      recipient: user._id,
      actor: event.organizer,
      type: NOTIFICATION_TYPES.EVENT_REGISTRATION,
      title: `Registered for ${event.title}`,
      message: `You are confirmed for "${event.title}" at ${event.venue}, ${event.city}.`,
      link: `/events/${event._id}`,
      entityType: 'EVENT',
      entityId: event._id,
    });

    return {
      registration,
      participantCount: reserved.participantCount,
      spotsLeft: Math.max(0, reserved.maxParticipants - reserved.participantCount),
    };
  });
}

export async function cancelEventRegistration(eventId, user) {
  return runWithOptionalTransaction(async (session) => {
    const opts = session ? { session } : {};
    const registration = await EventRegistration.findOneAndUpdate(
      { event: eventId, user: user._id, status: REGISTRATION_STATUS.REGISTERED },
      { $set: { status: REGISTRATION_STATUS.CANCELLED, cancelledAt: new Date() } },
      { new: true, ...opts }
    );

    if (!registration) {
      throw ApiError.notFound('Active registration not found for this event');
    }

    const updatedEvent = await Event.findOneAndUpdate(
      { _id: eventId, participantCount: { $gt: 0 } },
      { $inc: { participantCount: -1 } },
      { new: true, ...opts }
    );

    return {
      cancelled: true,
      participantCount: updatedEvent?.participantCount ?? 0,
    };
  });
}

export async function getEventAttendees(eventId, query = {}, viewer = null) {
  const event = await Event.findOne({ _id: eventId, isDeleted: false }).select('organizer community');
  if (!event) throw ApiError.notFound('Event not found');

  const isPrivileged =
    viewer &&
    (viewer.role === ROLES.SUPER_ADMIN ||
      String(event.organizer) === String(viewer._id) ||
      [MEMBERSHIP_ROLES.ADMIN, MEMBERSHIP_ROLES.MODERATOR].includes(
        await getUserCommunityRole(viewer, event.community)
      ));

  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const [regs, total] = await Promise.all([
    EventRegistration.find({ event: eventId, status: REGISTRATION_STATUS.REGISTERED })
      .sort({ updatedAt: -1, registeredAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'fullName username profileImage hometown privacy')
      .lean(),
    EventRegistration.countDocuments({ event: eventId, status: REGISTRATION_STATUS.REGISTERED }),
  ]);

  const items = regs
    .filter((r) => r.user && (isPrivileged || r.user.privacy?.showInEventAttendees !== false))
    .map((r) => ({
      _id: r._id,
      registeredAt: r.registeredAt,
      status: r.status,
      user: {
        _id: r.user._id,
        fullName: r.user.fullName,
        username: r.user.username,
        profileImage: r.user.profileImage,
        hometown: r.user.hometown,
      },
    }));

  return { items, total, page, limit };
}

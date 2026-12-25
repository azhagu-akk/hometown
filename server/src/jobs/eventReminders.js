import { Event, EventRegistration } from '../models/index.js';
import { EVENT_STATUS, NOTIFICATION_TYPES, REGISTRATION_STATUS } from '../constants/enums.js';
import { notifyMany } from '../services/notification.service.js';
import { logger } from '../utils/logger.js';

/**
 * Checks for upcoming events starting within the next 24 hours
 * and sends reminders to registered participants once per event.
 */
export async function dispatchUpcomingEventReminders() {
  try {
    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const events = await Event.find({
      isDeleted: false,
      status: EVENT_STATUS.UPCOMING,
      reminderSentAt: null,
      eventDate: { $gte: now, $lte: in24Hours },
    });

    for (const event of events) {
      const registrations = await EventRegistration.find({
        event: event._id,
        status: REGISTRATION_STATUS.REGISTERED,
      }).select('user');

      if (registrations.length > 0) {
        await notifyMany({
          recipients: registrations.map((r) => r.user),
          type: NOTIFICATION_TYPES.UPCOMING_EVENT,
          title: `Reminder: ${event.title}`,
          message: `"${event.title}" starts soon at ${event.venue}, ${event.city} (${event.startTime}).`,
          link: `/events/${event._id}`,
          entityType: 'EVENT',
          entityId: event._id,
        });
      }

      event.reminderSentAt = new Date();
      await event.save();
    }
  } catch (err) {
    logger.warn('Event reminder job failed:', err.message);
  }
}

export function startEventReminderScheduler(intervalMs = 30 * 60 * 1000) {
  const timer = setInterval(dispatchUpcomingEventReminders, intervalMs);
  if (timer.unref) timer.unref();
  return timer;
}

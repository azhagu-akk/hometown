import { z } from 'zod';
import { EVENT_STATUS } from '../constants/enums.js';
import { objectIdSchema } from './common.validator.js';

export const createEventSchema = {
  body: z.object({
    title: z.string().trim().min(3, 'Event title is required').max(140),
    description: z.string().trim().min(10, 'Event description must be at least 10 characters').max(3000),
    community: objectIdSchema,
    venue: z.string().trim().min(2, 'Venue is required').max(200),
    city: z.string().trim().min(2, 'City is required').max(80),
    state: z.string().trim().max(80).optional().default(''),
    eventDate: z.coerce.date(),
    startTime: z.string().trim().min(1, 'Start time is required').max(20),
    endTime: z.string().trim().max(20).optional().default(''),
    maxParticipants: z.coerce.number().int().min(1).max(100000).default(100),
    registrationDeadline: z.coerce.date().nullable().optional().default(null),
    category: z.string().trim().min(2).max(60).optional().default('Community Meeting'),
  }),
};

export const updateEventSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    title: z.string().trim().min(3).max(140).optional(),
    description: z.string().trim().min(10).max(3000).optional(),
    venue: z.string().trim().min(2).max(200).optional(),
    city: z.string().trim().min(2).max(80).optional(),
    state: z.string().trim().max(80).optional(),
    eventDate: z.coerce.date().optional(),
    startTime: z.string().trim().min(1).max(20).optional(),
    endTime: z.string().trim().max(20).optional(),
    maxParticipants: z.coerce.number().int().min(1).max(100000).optional(),
    registrationDeadline: z.coerce.date().nullable().optional(),
    category: z.string().trim().min(2).max(60).optional(),
    status: z.nativeEnum(EVENT_STATUS).optional(),
    cancellationReason: z.string().trim().max(400).optional(),
  }),
};

import { z } from 'zod';
import {
  COMMUNITY_TYPES,
  COMMUNITY_VISIBILITY,
  MEMBERSHIP_ROLES,
  MEMBERSHIP_STATUS,
} from '../constants/enums.js';
import { objectIdSchema } from './common.validator.js';

const ruleSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(400).optional().default(''),
});

export const createCommunitySchema = {
  body: z.object({
    name: z.string().trim().min(3, 'Community name must be at least 3 characters').max(100),
    type: z.nativeEnum(COMMUNITY_TYPES),
    locationName: z.string().trim().min(2, 'Village/town/city name is required').max(80),
    district: z.string().trim().max(80).optional().default(''),
    state: z.string().trim().min(2, 'State is required').max(80),
    country: z.string().trim().min(2).max(80).optional().default('India'),
    description: z.string().trim().min(15, 'Description must be at least 15 characters').max(1500),
    categories: z.array(z.string().trim().max(40)).max(10).optional().default([]),
    rules: z.array(ruleSchema).max(20).optional().default([]),
    visibility: z.nativeEnum(COMMUNITY_VISIBILITY).optional().default(COMMUNITY_VISIBILITY.PUBLIC),
    isFeatured: z.boolean().optional(),
  }),
};

export const updateCommunitySchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    name: z.string().trim().min(3).max(100).optional(),
    type: z.nativeEnum(COMMUNITY_TYPES).optional(),
    locationName: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().min(15).max(1500).optional(),
    district: z.string().trim().max(80).optional(),
    state: z.string().trim().min(2).max(80).optional(),
    country: z.string().trim().min(2).max(80).optional(),
    categories: z.array(z.string().trim().max(40)).max(10).optional(),
    rules: z.array(ruleSchema).max(20).optional(),
    visibility: z.nativeEnum(COMMUNITY_VISIBILITY).optional(),
    isFeatured: z.boolean().optional(),
  }),
};

export const reviewMembershipSchema = {
  params: z.object({
    id: objectIdSchema,
    membershipId: objectIdSchema,
  }),
  body: z.object({
    status: z.enum([
      MEMBERSHIP_STATUS.APPROVED,
      MEMBERSHIP_STATUS.REJECTED,
      MEMBERSHIP_STATUS.REMOVED,
    ]).optional(),
    role: z
      .enum([MEMBERSHIP_ROLES.MEMBER, MEMBERSHIP_ROLES.MODERATOR, MEMBERSHIP_ROLES.ADMIN])
      .optional(),
  }),
};

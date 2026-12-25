import { z } from 'zod';
import { MODERATION_STATUS, POST_TYPES } from '../constants/enums.js';
import { objectIdSchema } from './common.validator.js';

export const createPostSchema = {
  body: z.object({
    community: objectIdSchema,
    title: z.string().trim().max(160).optional().default(''),
    content: z.string().trim().min(1, 'Post content is required').max(5000),
    postType: z.nativeEnum(POST_TYPES).optional().default(POST_TYPES.GENERAL),
    category: z.string().trim().max(60).optional().default('General'),
    tags: z.union([z.array(z.string().trim().max(30)).max(10), z.string()]).optional().default([]),
  }),
};

export const updatePostSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    title: z.string().trim().max(160).optional(),
    content: z.string().trim().min(1).max(5000).optional(),
    postType: z.nativeEnum(POST_TYPES).optional(),
    category: z.string().trim().max(60).optional(),
    tags: z.array(z.string().trim().max(30)).max(10).optional(),
  }),
};

export const createCommentSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    content: z.string().trim().min(1, 'Comment cannot be empty').max(1500),
    parentComment: objectIdSchema.nullable().optional().default(null),
  }),
};

export const updateCommentSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    content: z.string().trim().min(1, 'Comment cannot be empty').max(1500),
  }),
};

export const sharePostSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    community: objectIdSchema.optional(),
    note: z.string().trim().max(500).optional().default(''),
  }),
};

export const moderateContentSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    moderationStatus: z.nativeEnum(MODERATION_STATUS),
    moderationNote: z.string().trim().max(500).optional().default(''),
  }),
};

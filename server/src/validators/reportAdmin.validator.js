import { z } from 'zod';
import {
  ACCOUNT_STATUS,
  CATEGORY_SCOPES,
  COMMUNITY_APPROVAL,
  REPORT_ENTITY_TYPES,
  REPORT_REASONS,
  REPORT_STATUS,
  ROLES,
} from '../constants/enums.js';
import { objectIdSchema } from './common.validator.js';

export const createReportSchema = {
  body: z.object({
    entityType: z.nativeEnum(REPORT_ENTITY_TYPES),
    entityId: objectIdSchema,
    community: objectIdSchema.nullable().optional().default(null),
    reason: z.nativeEnum(REPORT_REASONS),
    description: z.string().trim().max(1000).optional().default(''),
    evidence: z.array(z.string().trim().max(500)).max(5).optional().default([]),
  }),
};

export const updateReportSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    status: z.nativeEnum(REPORT_STATUS),
    actionTaken: z
      .enum(['NONE', 'HIDE_CONTENT', 'RESTORE_CONTENT', 'WARN_USER', 'SUSPEND_USER', 'ESCALATED', 'DISMISSED'])
      .optional()
      .default('NONE'),
    resolutionNotes: z.string().trim().max(1000).optional().default(''),
  }),
};

export const adminUserStatusSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    accountStatus: z.nativeEnum(ACCOUNT_STATUS),
    reason: z.string().trim().max(300).optional().default(''),
  }),
};

export const adminUserRoleSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    role: z.nativeEnum(ROLES),
  }),
};

export const adminCommunityApprovalSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    approvalStatus: z.enum([
      COMMUNITY_APPROVAL.APPROVED,
      COMMUNITY_APPROVAL.REJECTED,
      COMMUNITY_APPROVAL.ARCHIVED,
    ]),
    rejectionReason: z.string().trim().max(500).optional().default(''),
    isFeatured: z.boolean().optional(),
  }),
};

export const adminAssignAdminsSchema = {
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    userId: objectIdSchema,
    action: z.enum(['ADD_ADMIN', 'REMOVE_ADMIN', 'ADD_MODERATOR', 'REMOVE_MODERATOR']),
  }),
};

export const categorySchema = {
  body: z.object({
    name: z.string().trim().min(2).max(60),
    scope: z.nativeEnum(CATEGORY_SCOPES).optional().default(CATEGORY_SCOPES.GENERAL),
    description: z.string().trim().max(240).optional().default(''),
    color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional().default('#059669'),
    isActive: z.boolean().optional().default(true),
  }),
};

export const settingUpdateSchema = {
  body: z.object({
    key: z.string().trim().min(2).max(80),
    value: z.any(),
    description: z.string().trim().max(300).optional(),
    category: z.string().trim().max(40).optional(),
  }),
};

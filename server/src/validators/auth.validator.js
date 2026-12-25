import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password is too long')
  .regex(/[A-Za-z]/, 'Password must include at least one letter')
  .regex(/[0-9]/, 'Password must include at least one number');

export const registerSchema = {
  body: z.object({
    fullName: z.string().trim().min(2, 'Full name is required').max(80),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, 'Username must be at least 3 characters')
      .max(30)
      .regex(/^[a-z0-9_]+$/, 'Username may only contain letters, numbers, and underscores'),
    email: z.string().trim().toLowerCase().email('Valid email address is required').max(120),
    password: passwordSchema,
    hometown: z.string().trim().max(80).optional().default(''),
    currentCity: z.string().trim().max(80).optional().default(''),
    state: z.string().trim().max(80).optional().default(''),
    country: z.string().trim().max(80).optional().default('India'),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z.string().trim().toLowerCase().email('Valid email is required'),
    password: z.string().min(1, 'Password is required'),
  }),
};

export const forgotPasswordSchema = {
  body: z.object({
    email: z.string().trim().toLowerCase().email('Valid email is required'),
  }),
};

export const resetPasswordSchema = {
  body: z.object({
    token: z.string().trim().min(10, 'Reset token is required'),
    password: passwordSchema,
  }),
};

export const verifyEmailSchema = {
  body: z.object({
    token: z.string().trim().min(10, 'Verification token is required'),
  }),
};

export const updateProfileSchema = {
  body: z.object({
    fullName: z.string().trim().min(2).max(80).optional(),
    bio: z.string().trim().max(400).optional(),
    currentCity: z.string().trim().max(80).optional(),
    hometown: z.string().trim().max(80).optional(),
    district: z.string().trim().max(80).optional(),
    state: z.string().trim().max(80).optional(),
    country: z.string().trim().max(80).optional(),
    preferredLanguage: z.string().trim().max(40).optional(),
    occupation: z.string().trim().max(80).optional(),
    interests: z.array(z.string().trim().max(40)).max(15).optional(),
    dateOfBirth: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).nullable().optional(),
  }),
};

export const updatePasswordSchema = {
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
  }),
};

export const updatePrivacySchema = {
  body: z.object({
    showEmail: z.boolean().optional(),
    showDateOfBirth: z.boolean().optional(),
    showOccupation: z.boolean().optional(),
    showCurrentCity: z.boolean().optional(),
    showInEventAttendees: z.boolean().optional(),
    allowCommunityInvites: z.boolean().optional(),
  }),
};

export const updateNotificationPrefsSchema = {
  body: z.object({
    inApp: z.boolean().optional(),
    email: z.boolean().optional(),
    newPosts: z.boolean().optional(),
    comments: z.boolean().optional(),
    likes: z.boolean().optional(),
    events: z.boolean().optional(),
    announcements: z.boolean().optional(),
    memberships: z.boolean().optional(),
  }),
};

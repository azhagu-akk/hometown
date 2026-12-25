import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const boolFromEnv = (defaultVal = false) =>
  z
    .string()
    .optional()
    .transform((v) => {
      if (v === undefined || v === '') return defaultVal;
      return v === 'true' || v === '1';
    });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  SERVER_URL: z.string().default('http://localhost:5000'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),
  MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/hometown_hub'),

  JWT_ACCESS_SECRET: z.string().min(16).default('dev_access_secret_key_change_in_production_32chars'),
  JWT_REFRESH_SECRET: z.string().min(16).default('dev_refresh_secret_key_change_in_production_32chars'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  COOKIE_SECURE: boolFromEnv(false),
  COOKIE_DOMAIN: z.string().optional().default(''),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(25),

  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  CLOUDINARY_FOLDER: z.string().optional().default('hometown-hub'),

  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(5),
  MAX_FILES_PER_POST: z.coerce.number().int().positive().default(5),

  SEED_ADMIN_EMAIL: z.string().email().default('admin@hometownhub.com'),
  SEED_COMMUNITY_ADMIN_EMAIL: z.string().email().default('community@hometownhub.com'),
  SEED_USER_EMAIL: z.string().email().default('user@hometownhub.com'),
  SEED_DEFAULT_PASSWORD: z.string().min(8).default('ChangeMe@123!'),

  // Email Provider: auto | smtp | brevo | console
  // In auto mode: uses Brevo in production (when BREVO_API_KEY set), SMTP when SMTP_HOST set, else console.
  EMAIL_PROVIDER: z.enum(['auto', 'smtp', 'brevo', 'console']).default('auto'),
  EMAIL_FROM: z.string().default('noreply@hometownhub.com'),
  EMAIL_FROM_NAME: z.string().default('Hometown Hub'),

  // Local / Development SMTP settings
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: boolFromEnv(false),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),

  // Live / Production Brevo API settings
  BREVO_API_KEY: z.string().optional().default(''),
  BREVO_API_URL: z.string().default('https://api.brevo.com/v3/smtp/email'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  throw new Error('Environment validation failed');
}

const raw = parsed.data;

if (raw.NODE_ENV === 'production') {
  const weakSecrets =
    raw.JWT_ACCESS_SECRET.startsWith('dev_') || raw.JWT_REFRESH_SECRET.startsWith('dev_');
  if (weakSecrets) {
    throw new Error('Production environment requires strong JWT_ACCESS_SECRET and JWT_REFRESH_SECRET');
  }
  if (!process.env.MONGODB_URI) {
    throw new Error('Production environment requires MONGODB_URI');
  }
  if (!process.env.CLIENT_URL) {
    throw new Error('Production environment requires CLIENT_URL');
  }
}

const resolvedEmailProvider = (() => {
  if (raw.NODE_ENV === 'test') return 'console';
  if (raw.EMAIL_PROVIDER !== 'auto') return raw.EMAIL_PROVIDER;
  if (raw.NODE_ENV === 'production' && raw.BREVO_API_KEY) return 'brevo';
  if (raw.SMTP_HOST) return 'smtp';
  if (raw.BREVO_API_KEY) return 'brevo';
  return 'console';
})();

const normalizeOrigin = (value = '') => value.trim().replace(/\/+$/, '').toLowerCase();

const normalizedClientUrl = normalizeOrigin(raw.CLIENT_URL);
const corsOrigins = [
  ...new Set(
    [...raw.CORS_ORIGINS.split(','), normalizedClientUrl]
      .map(normalizeOrigin)
      .filter(Boolean)
  ),
];

export const env = {
  ...raw,
  CLIENT_URL: raw.CLIENT_URL.trim().replace(/\/+$/, ''),
  SERVER_URL: raw.SERVER_URL.trim().replace(/\/+$/, ''),
  isProd: raw.NODE_ENV === 'production',
  isTest: raw.NODE_ENV === 'test',
  isDev: raw.NODE_ENV === 'development',
  resolvedEmailProvider,
  smtpConfigured: Boolean(raw.SMTP_HOST),
  brevoConfigured: Boolean(raw.BREVO_API_KEY),
  corsOrigins,
  cloudinaryConfigured: Boolean(
    raw.CLOUDINARY_CLOUD_NAME && raw.CLOUDINARY_API_KEY && raw.CLOUDINARY_API_SECRET
  ),
  maxFileSizeBytes: raw.MAX_FILE_SIZE_MB * 1024 * 1024,
};

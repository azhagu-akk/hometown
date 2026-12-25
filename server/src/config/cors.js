import { env } from './env.js';
import { logger } from '../utils/logger.js';

function normalizeOrigin(origin = '') {
  return String(origin).trim().replace(/\/+$/, '').toLowerCase();
}

function matchesPattern(origin, allowed) {
  if (allowed === '*') return true;
  if (origin === allowed) return true;
  // Support explicit wildcard entries such as https://*.netlify.app in CORS_ORIGINS
  if (allowed.includes('*.')) {
    const escaped = allowed
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\*\\\./g, '[^./]+\\.');
    return new RegExp(`^${escaped}$`).test(origin);
  }
  return false;
}

export function isOriginAllowed(origin) {
  // Allow non-browser requests (Postman, curl, mobile apps, health checks)
  if (!origin) return true;
  const normalized = normalizeOrigin(origin);
  if (env.corsOrigins.some((allowed) => matchesPattern(normalized, allowed))) {
    return true;
  }
  if (env.isDev && (normalized.startsWith('http://localhost:') || normalized.startsWith('http://127.0.0.1:'))) {
    return true;
  }
  return false;
}

export const corsOptions = {
  origin(origin, callback) {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    logger.warn(`Blocked CORS origin "${origin}". Allowed: ${env.corsOrigins.join(', ')}`);
    return callback(new Error(`Origin ${origin} is not allowed by CORS policy`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['X-Total-Count'],
  maxAge: 86400,
};

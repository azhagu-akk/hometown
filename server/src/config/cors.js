import { env } from './env.js';

export const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser requests (Postman, curl, mobile apps, health checks)
    if (!origin) return callback(null, true);
    if (env.corsOrigins.includes(origin) || origin === env.CLIENT_URL) {
      return callback(null, true);
    }
    if (env.isDev && (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:'))) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} is not allowed by CORS policy`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['X-Total-Count'],
  maxAge: 86400,
};

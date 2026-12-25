import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { corsOptions } from './config/cors.js';
import { env } from './config/env.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { sanitizeRequest } from './middleware/sanitize.js';
import { notFoundHandler } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';

export function createApp() {
  const app = express();

  // Trust reverse proxy headers in production (Render/Railway/etc.)
  if (env.isProd) {
    app.set('trust proxy', 1);
  }

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: env.isProd ? undefined : false,
    })
  );

  // CORS with credentials
  app.use(cors(corsOptions));

  // Parsers
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());

  // Sanitize input against NoSQL injection & script tags
  app.use(sanitizeRequest);

  // Logging
  if (!env.isTest) {
    app.use(morgan(env.isProd ? 'combined' : 'dev'));
  }

  // Rate limiting on API routes
  app.use('/api', apiLimiter);

  // Versioned REST API
  app.use('/api/v1', apiRoutes);

  app.get('/', (_req, res) => {
    res.json({
      name: 'Hometown Hub API',
      tagline: 'Stay Connected to Your Roots, Wherever You Are.',
      docs: '/api/v1/health',
    });
  });

  // Centralized 404 & Error Handler
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();

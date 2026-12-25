import http from 'http';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { initSocketServer } from './sockets/index.js';
import { startEventReminderScheduler } from './jobs/eventReminders.js';
import { verifyEmailTransport } from './utils/email.js';
import { logger } from './utils/logger.js';

async function bootstrap() {
  await connectDB();
  await verifyEmailTransport();

  const app = createApp();
  const server = http.createServer(app);
  app.set("trust proxy", 1);

  initSocketServer(server);
  startEventReminderScheduler();

  server.listen(env.PORT, () => {
    logger.info(`Hometown Hub server running in ${env.NODE_ENV} mode on ${env.SERVER_URL}`);
    logger.info(`REST API ready at ${env.SERVER_URL}/api/v1`);
    logger.info(`Email provider: ${env.resolvedEmailProvider.toUpperCase()}`);
    logger.info(`Cloudinary configured: ${env.cloudinaryConfigured ? 'YES' : 'NO (dev inline fallback)'}`);
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled Promise Rejection:', reason);
  });
}

bootstrap().catch((err) => {
  logger.error('Failed to start Hometown Hub server:', err.message);
  process.exit(1);
});

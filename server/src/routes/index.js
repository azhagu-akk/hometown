import { Router } from 'express';
import { getDBStatus } from '../config/db.js';
import { optionalAuth } from '../middleware/auth.js';
import * as searchController from '../controllers/search.controller.js';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import communityRoutes from './community.routes.js';
import postRoutes from './post.routes.js';
import commentRoutes from './comment.routes.js';
import eventRoutes from './event.routes.js';
import notificationRoutes from './notification.routes.js';
import reportRoutes from './report.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'Hometown Hub API',
    version: 'v1',
    database: getDBStatus(),
    timestamp: new Date().toISOString(),
  });
});

router.get('/search', optionalAuth, searchController.search);
router.get('/discover', optionalAuth, searchController.discover);
router.get('/stats/public', searchController.publicStats);
router.get('/categories', searchController.categories);

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/communities', communityRoutes);
router.use('/posts', postRoutes);
router.use('/comments', commentRoutes);
router.use('/events', eventRoutes);
router.use('/notifications', notificationRoutes);
router.use('/reports', reportRoutes);
router.use('/admin', adminRoutes);

export default router;

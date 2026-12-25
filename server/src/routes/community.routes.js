import { Router } from 'express';
import * as communityController from '../controllers/community.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { requireCommunityRole } from '../middleware/rbac.js';
import { uploadCommunityMedia } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { MEMBERSHIP_ROLES } from '../constants/enums.js';
import {
  createCommunitySchema,
  reviewMembershipSchema,
  updateCommunitySchema,
} from '../validators/community.validator.js';
import { idParamSchema } from '../validators/common.validator.js';

const router = Router();

router.get('/', optionalAuth, communityController.listCommunities);
router.get('/recommendations', authenticate, communityController.getRecommendations);
router.get('/check-duplicate', authenticate, communityController.checkDuplicate);
router.post('/', authenticate, validate(createCommunitySchema), communityController.createCommunity);
router.get('/:slug', optionalAuth, communityController.getCommunity);

router.patch(
  '/:id',
  authenticate,
  validate(updateCommunitySchema),
  requireCommunityRole([MEMBERSHIP_ROLES.ADMIN]),
  communityController.updateCommunity
);
router.post(
  '/:id/media',
  authenticate,
  validate({ params: idParamSchema }),
  requireCommunityRole([MEMBERSHIP_ROLES.ADMIN]),
  uploadCommunityMedia,
  communityController.uploadMedia
);
router.delete(
  '/:id',
  authenticate,
  validate({ params: idParamSchema }),
  requireCommunityRole([MEMBERSHIP_ROLES.ADMIN]),
  communityController.deleteCommunity
);

router.post('/:id/join', authenticate, validate({ params: idParamSchema }), communityController.joinCommunity);
router.post('/:id/leave', authenticate, validate({ params: idParamSchema }), communityController.leaveCommunity);

router.get('/:id/members', optionalAuth, validate({ params: idParamSchema }), communityController.listMembers);
router.get(
  '/:id/requests',
  authenticate,
  validate({ params: idParamSchema }),
  requireCommunityRole([MEMBERSHIP_ROLES.ADMIN, MEMBERSHIP_ROLES.MODERATOR]),
  communityController.listRequests
);
router.patch(
  '/:id/members/:membershipId',
  authenticate,
  validate(reviewMembershipSchema),
  requireCommunityRole([MEMBERSHIP_ROLES.ADMIN, MEMBERSHIP_ROLES.MODERATOR]),
  communityController.updateMembership
);
router.get(
  '/:id/dashboard',
  authenticate,
  validate({ params: idParamSchema }),
  requireCommunityRole([MEMBERSHIP_ROLES.ADMIN, MEMBERSHIP_ROLES.MODERATOR]),
  communityController.getDashboard
);

export default router;

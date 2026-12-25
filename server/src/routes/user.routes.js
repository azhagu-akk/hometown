import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { uploadSingleImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  updateNotificationPrefsSchema,
  updatePasswordSchema,
  updatePrivacySchema,
  updateProfileSchema,
} from '../validators/auth.validator.js';
import { idParamSchema } from '../validators/common.validator.js';

const router = Router();

router.get('/me', authenticate, userController.getMyProfile);
router.patch('/me', authenticate, validate(updateProfileSchema), userController.updateMyProfile);
router.patch('/me/password', authenticate, validate(updatePasswordSchema), userController.updateMyPassword);
router.patch('/me/privacy', authenticate, validate(updatePrivacySchema), userController.updateMyPrivacy);
router.patch(
  '/me/notifications',
  authenticate,
  validate(updateNotificationPrefsSchema),
  userController.updateMyNotifications
);
router.post('/me/avatar', authenticate, uploadSingleImage, userController.uploadMyAvatar);
router.get('/', optionalAuth, userController.listUsers);
router.get('/:id', optionalAuth, validate({ params: idParamSchema }), userController.getUserProfile);

export default router;

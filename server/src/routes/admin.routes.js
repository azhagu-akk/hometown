import { Router } from 'express';
import * as adminController from '../controllers/admin.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireRoles } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../constants/enums.js';
import { idParamSchema } from '../validators/common.validator.js';
import {
  adminAssignAdminsSchema,
  adminCommunityApprovalSchema,
  adminUserRoleSchema,
  adminUserStatusSchema,
  categorySchema,
  settingUpdateSchema,
} from '../validators/reportAdmin.validator.js';

const router = Router();

router.use(authenticate, requireRoles(ROLES.SUPER_ADMIN));

router.get('/dashboard', adminController.dashboard);
router.get('/analytics', adminController.analytics);

router.get('/users', adminController.listUsers);
router.patch('/users/:id/status', validate(adminUserStatusSchema), adminController.updateUserStatus);
router.patch('/users/:id/role', validate(adminUserRoleSchema), adminController.updateUserRole);

router.get('/communities', adminController.listCommunities);
router.get('/membership-requests', adminController.listPendingMembershipRequests);
router.patch(
  '/communities/:id/approval',
  validate(adminCommunityApprovalSchema),
  adminController.approveCommunity
);
router.patch(
  '/communities/:id/staff',
  validate(adminAssignAdminsSchema),
  adminController.assignStaff
);

router.get('/posts', adminController.listPosts);
router.get('/events', adminController.listEvents);
router.get('/reports', adminController.listReports);
router.get('/activity-logs', adminController.listActivityLogs);

router.post('/categories', validate(categorySchema), adminController.createCategory);
router.patch('/categories/:id', validate({ params: idParamSchema }), adminController.updateCategory);
router.delete('/categories/:id', validate({ params: idParamSchema }), adminController.deleteCategory);

router.get('/settings', adminController.listSettings);
router.patch('/settings', validate(settingUpdateSchema), adminController.upsertSetting);

export default router;

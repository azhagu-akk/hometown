import { Router } from 'express';
import * as reportController from '../controllers/report.controller.js';
import { authenticate } from '../middleware/auth.js';
import { requireRoles } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../constants/enums.js';
import { idParamSchema } from '../validators/common.validator.js';
import { createReportSchema, updateReportSchema } from '../validators/reportAdmin.validator.js';

const router = Router();

router.use(authenticate);

router.post('/', validate(createReportSchema), reportController.createReport);
router.get(
  '/',
  requireRoles(ROLES.MODERATOR, ROLES.COMMUNITY_ADMIN, ROLES.SUPER_ADMIN),
  reportController.listReports
);
router.get(
  '/:id',
  requireRoles(ROLES.MODERATOR, ROLES.COMMUNITY_ADMIN, ROLES.SUPER_ADMIN),
  validate({ params: idParamSchema }),
  reportController.getReport
);
router.patch(
  '/:id',
  requireRoles(ROLES.MODERATOR, ROLES.COMMUNITY_ADMIN, ROLES.SUPER_ADMIN),
  validate(updateReportSchema),
  reportController.updateReport
);

export default router;

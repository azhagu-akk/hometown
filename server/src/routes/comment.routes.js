import { Router } from 'express';
import * as postController from '../controllers/post.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.validator.js';
import { moderateContentSchema, updateCommentSchema } from '../validators/post.validator.js';

const router = Router();

router.patch('/:id', authenticate, validate(updateCommentSchema), postController.updateComment);
router.delete('/:id', authenticate, validate({ params: idParamSchema }), postController.deleteComment);
router.patch('/:id/moderate', authenticate, validate(moderateContentSchema), postController.moderateComment);

export default router;

import { Router } from 'express';
import * as postController from '../controllers/post.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { uploadPostImages } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.validator.js';
import {
  createCommentSchema,
  createPostSchema,
  moderateContentSchema,
  sharePostSchema,
  updatePostSchema,
} from '../validators/post.validator.js';

const router = Router();

router.get('/', optionalAuth, postController.listPosts);
router.get('/feed', authenticate, postController.getFeed);
router.get('/saved', authenticate, postController.listSavedPosts);
router.post('/', authenticate, uploadPostImages, validate(createPostSchema), postController.createPost);

router.get('/:id', optionalAuth, validate({ params: idParamSchema }), postController.getPost);
router.patch('/:id', authenticate, validate(updatePostSchema), postController.updatePost);
router.delete('/:id', authenticate, validate({ params: idParamSchema }), postController.deletePost);

router.post('/:id/like', authenticate, validate({ params: idParamSchema }), postController.toggleLike);
router.post('/:id/save', authenticate, validate({ params: idParamSchema }), postController.toggleSave);
router.post('/:id/share', authenticate, validate(sharePostSchema), postController.sharePost);
router.patch('/:id/pin', authenticate, validate({ params: idParamSchema }), postController.togglePin);
router.patch('/:id/moderate', authenticate, validate(moderateContentSchema), postController.moderatePost);

router.get('/:id/comments', optionalAuth, validate({ params: idParamSchema }), postController.listComments);
router.post('/:id/comments', authenticate, validate(createCommentSchema), postController.createComment);

export default router;

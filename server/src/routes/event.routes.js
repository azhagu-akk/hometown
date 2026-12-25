import { Router } from 'express';
import * as eventController from '../controllers/event.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { uploadSingleImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.validator.js';
import { createEventSchema, updateEventSchema } from '../validators/event.validator.js';

const router = Router();

router.get('/', optionalAuth, eventController.listEvents);
router.get('/my', authenticate, eventController.listMyEvents);
router.post('/', authenticate, uploadSingleImage, validate(createEventSchema), eventController.createEvent);
router.get('/:id', optionalAuth, validate({ params: idParamSchema }), eventController.getEvent);
router.patch('/:id', authenticate, validate(updateEventSchema), eventController.updateEvent);
router.delete('/:id', authenticate, validate({ params: idParamSchema }), eventController.deleteEvent);
router.post('/:id/register', authenticate, validate({ params: idParamSchema }), eventController.register);
router.delete(
  '/:id/register',
  authenticate,
  validate({ params: idParamSchema }),
  eventController.cancelRegistration
);
router.get('/:id/attendees', optionalAuth, validate({ params: idParamSchema }), eventController.getAttendees);

export default router;

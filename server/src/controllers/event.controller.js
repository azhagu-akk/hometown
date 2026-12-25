import * as eventService from '../services/event.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listEvents = asyncHandler(async (req, res) => {
  const result = await eventService.listEvents(req.query, req.user);
  return ApiResponse.paginated(res, result);
});

export const listMyEvents = asyncHandler(async (req, res) => {
  const result = await eventService.listMyEvents(req.user._id, req.query);
  return ApiResponse.paginated(res, result);
});

export const getEvent = asyncHandler(async (req, res) => {
  const event = await eventService.getEventById(req.params.id, req.user);
  return ApiResponse.success(res, { data: event });
});

export const createEvent = asyncHandler(async (req, res) => {
  const event = await eventService.createEvent(req.body, req.file, req.user, req);
  return ApiResponse.created(res, { message: 'Event created successfully', data: event });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const event = await eventService.updateEvent(req.params.id, req.body, req.user, req);
  return ApiResponse.success(res, { message: 'Event updated', data: event });
});

export const deleteEvent = asyncHandler(async (req, res) => {
  await eventService.deleteEvent(req.params.id, req.user, req);
  return ApiResponse.success(res, { message: 'Event deleted' });
});

export const register = asyncHandler(async (req, res) => {
  const result = await eventService.registerForEvent(req.params.id, req.user);
  return ApiResponse.created(res, { message: 'Successfully registered for event', data: result });
});

export const cancelRegistration = asyncHandler(async (req, res) => {
  const result = await eventService.cancelEventRegistration(req.params.id, req.user);
  return ApiResponse.success(res, { message: 'Event registration cancelled', data: result });
});

export const getAttendees = asyncHandler(async (req, res) => {
  const result = await eventService.getEventAttendees(req.params.id, req.query, req.user);
  return ApiResponse.paginated(res, result);
});

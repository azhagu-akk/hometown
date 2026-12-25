import mongoose from 'mongoose';
import { EVENT_STATUS } from '../constants/enums.js';

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 140 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    bannerImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', required: true, index: true },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    venue: { type: String, required: true, trim: true, maxlength: 200 },
    city: { type: String, required: true, trim: true, maxlength: 80, index: true },
    state: { type: String, trim: true, maxlength: 80, default: '' },
    eventDate: { type: Date, required: true, index: true },
    startTime: { type: String, required: true, trim: true, maxlength: 20 },
    endTime: { type: String, trim: true, maxlength: 20, default: '' },
    maxParticipants: { type: Number, required: true, min: 1, max: 100000, default: 100 },
    participantCount: { type: Number, default: 0, min: 0 },
    registrationDeadline: { type: Date, default: null },
    category: {
      type: String,
      trim: true,
      minlength: 2,
      maxlength: 60,
      default: 'Community Meeting',
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(EVENT_STATUS),
      default: EVENT_STATUS.UPCOMING,
      index: true,
    },
    cancellationReason: { type: String, trim: true, maxlength: 400, default: '' },
    reminderSentAt: { type: Date, default: null },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

eventSchema.index({ status: 1, eventDate: 1 });
eventSchema.index({ community: 1, eventDate: 1 });
eventSchema.index({ title: 'text', description: 'text', venue: 'text', city: 'text', category: 'text' });

export const Event = mongoose.model('Event', eventSchema);

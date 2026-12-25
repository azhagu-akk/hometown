import mongoose from 'mongoose';
import { REGISTRATION_STATUS } from '../constants/enums.js';

const eventRegistrationSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: Object.values(REGISTRATION_STATUS),
      default: REGISTRATION_STATUS.REGISTERED,
      index: true,
    },
    registeredAt: { type: Date, default: Date.now },
    cancelledAt: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 240, default: '' },
  },
  { timestamps: true }
);

eventRegistrationSchema.index({ event: 1, user: 1 }, { unique: true });
eventRegistrationSchema.index({ user: 1, status: 1 });

export const EventRegistration = mongoose.model('EventRegistration', eventRegistrationSchema);

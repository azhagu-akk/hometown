import mongoose from 'mongoose';
import {
  REPORT_ENTITY_TYPES,
  REPORT_REASONS,
  REPORT_STATUS,
} from '../constants/enums.js';

const reportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', default: null, index: true },
    entityType: {
      type: String,
      enum: Object.values(REPORT_ENTITY_TYPES),
      required: true,
      index: true,
    },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    reason: {
      type: String,
      enum: Object.values(REPORT_REASONS),
      required: true,
      index: true,
    },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    evidence: { type: [String], default: [] },
    status: {
      type: String,
      enum: Object.values(REPORT_STATUS),
      default: REPORT_STATUS.PENDING,
      index: true,
    },
    assignedModerator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    actionTaken: {
      type: String,
      enum: ['NONE', 'HIDE_CONTENT', 'RESTORE_CONTENT', 'WARN_USER', 'SUSPEND_USER', 'ESCALATED', 'DISMISSED'],
      default: 'NONE',
    },
    resolutionNotes: { type: String, trim: true, maxlength: 1000, default: '' },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ community: 1, status: 1 });
reportSchema.index({ reporter: 1, entityType: 1, entityId: 1 });

export const Report = mongoose.model('Report', reportSchema);

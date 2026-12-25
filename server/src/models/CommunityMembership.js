import mongoose from 'mongoose';
import { MEMBERSHIP_ROLES, MEMBERSHIP_STATUS } from '../constants/enums.js';

const communityMembershipSchema = new mongoose.Schema(
  {
    community: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Community',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: Object.values(MEMBERSHIP_ROLES),
      default: MEMBERSHIP_ROLES.MEMBER,
    },
    status: {
      type: String,
      enum: Object.values(MEMBERSHIP_STATUS),
      default: MEMBERSHIP_STATUS.PENDING,
      index: true,
    },
    message: { type: String, trim: true, maxlength: 300, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    joinedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

communityMembershipSchema.index({ community: 1, user: 1 }, { unique: true });
communityMembershipSchema.index({ community: 1, status: 1, role: 1 });
communityMembershipSchema.index({ user: 1, status: 1 });

export const CommunityMembership = mongoose.model('CommunityMembership', communityMembershipSchema);

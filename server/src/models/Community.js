import mongoose from 'mongoose';
import {
  COMMUNITY_APPROVAL,
  COMMUNITY_TYPES,
  COMMUNITY_VISIBILITY,
} from '../constants/enums.js';

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
  },
  { _id: false }
);

const communitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    normalizedKey: { type: String, required: true, unique: true, trim: true },
    type: {
      type: String,
      enum: Object.values(COMMUNITY_TYPES),
      required: true,
      index: true,
    },
    locationName: { type: String, required: true, trim: true, maxlength: 80 },
    district: { type: String, trim: true, maxlength: 80, default: '' },
    state: { type: String, required: true, trim: true, maxlength: 80 },
    country: { type: String, required: true, trim: true, maxlength: 80, default: 'India' },
    description: { type: String, required: true, trim: true, maxlength: 1500 },
    coverImage: { type: imageSchema, default: () => ({ url: '', publicId: '' }) },
    profileImage: { type: imageSchema, default: () => ({ url: '', publicId: '' }) },
    categories: { type: [String], default: [] },
    rules: {
      type: [
        {
          title: { type: String, required: true, trim: true, maxlength: 100 },
          description: { type: String, trim: true, maxlength: 400, default: '' },
        },
      ],
      default: [],
    },
    visibility: {
      type: String,
      enum: Object.values(COMMUNITY_VISIBILITY),
      default: COMMUNITY_VISIBILITY.PUBLIC,
      index: true,
    },
    approvalStatus: {
      type: String,
      enum: Object.values(COMMUNITY_APPROVAL),
      default: COMMUNITY_APPROVAL.PENDING,
      index: true,
    },
    rejectionReason: { type: String, trim: true, maxlength: 500, default: '' },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    approvedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    moderators: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    memberCount: { type: Number, default: 0, min: 0 },
    postCount: { type: Number, default: 0, min: 0 },
    eventCount: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

communitySchema.index({ state: 1, district: 1, locationName: 1 });
communitySchema.index({ approvalStatus: 1, memberCount: -1 });
communitySchema.index({
  name: 'text',
  locationName: 'text',
  district: 'text',
  state: 'text',
  country: 'text',
  description: 'text',
});

export const Community = mongoose.model('Community', communitySchema);

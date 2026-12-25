import mongoose from 'mongoose';
import { MODERATION_STATUS, POST_TYPES } from '../constants/enums.js';

const postImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    alt: { type: String, default: '' },
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    community: { type: mongoose.Schema.Types.ObjectId, ref: 'Community', required: true, index: true },
    title: { type: String, trim: true, maxlength: 160, default: '' },
    content: { type: String, required: true, trim: true, minlength: 1, maxlength: 5000 },
    images: { type: [postImageSchema], default: [] },
    postType: {
      type: String,
      enum: Object.values(POST_TYPES),
      default: POST_TYPES.GENERAL,
      index: true,
    },
    category: { type: String, trim: true, maxlength: 60, default: 'General', index: true },
    tags: { type: [String], default: [] },
    likeCount: { type: Number, default: 0, min: 0 },
    commentCount: { type: Number, default: 0, min: 0 },
    shareCount: { type: Number, default: 0, min: 0 },
    saveCount: { type: Number, default: 0, min: 0 },
    isPinned: { type: Boolean, default: false, index: true },
    pinnedAt: { type: Date, default: null },
    pinnedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    moderationStatus: {
      type: String,
      enum: Object.values(MODERATION_STATUS),
      default: MODERATION_STATUS.ACTIVE,
      index: true,
    },
    moderationNote: { type: String, trim: true, maxlength: 500, default: '' },
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    moderatedAt: { type: Date, default: null },
    sharedFrom: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', default: null },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

postSchema.index({ community: 1, isPinned: -1, createdAt: -1 });
postSchema.index({ moderationStatus: 1, isDeleted: 1, createdAt: -1 });
postSchema.index({ likeCount: -1, commentCount: -1, createdAt: -1 });
postSchema.index({ title: 'text', content: 'text', tags: 'text', category: 'text' });

export const Post = mongoose.model('Post', postSchema);

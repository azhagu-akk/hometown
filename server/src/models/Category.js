import mongoose from 'mongoose';
import { CATEGORY_SCOPES } from '../constants/enums.js';

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    scope: {
      type: String,
      enum: Object.values(CATEGORY_SCOPES),
      default: CATEGORY_SCOPES.GENERAL,
      index: true,
    },
    description: { type: String, trim: true, maxlength: 240, default: '' },
    color: { type: String, trim: true, default: '#059669' },
    isActive: { type: Boolean, default: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

export const Category = mongoose.model('Category', categorySchema);

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ACCOUNT_STATUS, ROLES } from '../constants/enums.js';

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 30,
      match: /^[a-z0-9_]+$/,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 120,
    },
    passwordHash: { type: String, required: true, select: false },
    profileImage: { type: imageSchema, default: () => ({ url: '', publicId: '' }) },
    bio: { type: String, trim: true, maxlength: 400, default: '' },
    currentCity: { type: String, trim: true, maxlength: 80, default: '' },
    hometown: { type: String, trim: true, maxlength: 80, default: '' },
    district: { type: String, trim: true, maxlength: 80, default: '' },
    state: { type: String, trim: true, maxlength: 80, default: '' },
    country: { type: String, trim: true, maxlength: 80, default: 'India' },
    preferredLanguage: { type: String, trim: true, maxlength: 40, default: 'English' },
    occupation: { type: String, trim: true, maxlength: 80, default: '' },
    interests: { type: [String], default: [] },
    dateOfBirth: { type: Date, default: null },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.USER,
      index: true,
    },
    accountStatus: {
      type: String,
      enum: Object.values(ACCOUNT_STATUS),
      default: ACCOUNT_STATUS.ACTIVE,
      index: true,
    },
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationTokenHash: { type: String, select: false, default: null },
    emailVerificationExpires: { type: Date, select: false, default: null },
    passwordResetTokenHash: { type: String, select: false, default: null },
    passwordResetExpires: { type: Date, select: false, default: null },
    refreshTokens: {
      type: [
        {
          tokenHash: { type: String, required: true },
          expiresAt: { type: Date, required: true },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      select: false,
      default: [],
    },
    privacy: {
      showEmail: { type: Boolean, default: false },
      showDateOfBirth: { type: Boolean, default: false },
      showOccupation: { type: Boolean, default: true },
      showCurrentCity: { type: Boolean, default: true },
      showInEventAttendees: { type: Boolean, default: true },
      allowCommunityInvites: { type: Boolean, default: true },
    },
    notificationPreferences: {
      inApp: { type: Boolean, default: true },
      email: { type: Boolean, default: true },
      newPosts: { type: Boolean, default: true },
      comments: { type: Boolean, default: true },
      likes: { type: Boolean, default: true },
      events: { type: Boolean, default: true },
      announcements: { type: Boolean, default: true },
      memberships: { type: Boolean, default: true },
    },
    warningCount: { type: Number, default: 0 },
    lastActiveAt: { type: Date, default: Date.now, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.refreshTokens;
        delete ret.emailVerificationTokenHash;
        delete ret.emailVerificationExpires;
        delete ret.passwordResetTokenHash;
        delete ret.passwordResetExpires;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ hometown: 1, state: 1 });
userSchema.index({ fullName: 'text', username: 'text', hometown: 'text', currentCity: 'text', state: 'text' });

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.methods.toPublicProfile = function ({ viewerId = null, isAdmin = false } = {}) {
  const isOwner = viewerId && String(viewerId) === String(this._id);
  const profile = {
    _id: this._id,
    fullName: this.fullName,
    username: this.username,
    profileImage: this.profileImage,
    bio: this.bio,
    hometown: this.hometown,
    district: this.district,
    state: this.state,
    country: this.country,
    preferredLanguage: this.preferredLanguage,
    interests: this.interests,
    role: this.role,
    accountStatus: this.accountStatus,
    isEmailVerified: this.isEmailVerified,
    createdAt: this.createdAt,
    lastActiveAt: this.lastActiveAt,
  };

  if (isOwner || isAdmin || this.privacy?.showCurrentCity) {
    profile.currentCity = this.currentCity;
  }
  if (isOwner || isAdmin || this.privacy?.showOccupation) {
    profile.occupation = this.occupation;
  }
  if (isOwner || isAdmin || this.privacy?.showEmail) {
    profile.email = this.email;
  }
  if (isOwner || isAdmin || this.privacy?.showDateOfBirth) {
    profile.dateOfBirth = this.dateOfBirth;
  }
  if (isOwner || isAdmin) {
    profile.privacy = this.privacy;
    profile.notificationPreferences = this.notificationPreferences;
    profile.warningCount = this.warningCount;
  }

  return profile;
};

userSchema.statics.hashPassword = async function (plainPassword) {
  return bcrypt.hash(plainPassword, 12);
};

export const User = mongoose.model('User', userSchema);

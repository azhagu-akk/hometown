import { User } from '../models/index.js';
import { deleteImageByPublicId, uploadImageBuffer } from '../config/cloudinary.js';
import { ROLES } from '../constants/enums.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination } from '../utils/pagination.js';
import { escapeRegex } from '../utils/slugify.js';

export async function getUserById(targetId, viewer) {
  const user = await User.findOne({ _id: targetId, isDeleted: false });
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  const isAdmin = viewer?.role === ROLES.SUPER_ADMIN;
  return user.toPublicProfile({ viewerId: viewer?._id, isAdmin });
}

export async function listUsers(query = {}, viewer) {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 50, maxLimit: 100 });
  const filter = { isDeleted: false };

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ fullName: regex }, { username: regex }, { hometown: regex }, { currentCity: regex }];
  }
  if (query.hometown) {
    filter.hometown = new RegExp(escapeRegex(query.hometown.trim()), 'i');
  }
  if (query.state) {
    filter.state = new RegExp(escapeRegex(query.state.trim()), 'i');
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ updatedAt: -1, createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  const isAdmin = viewer?.role === ROLES.SUPER_ADMIN;
  const items = users.map((u) => u.toPublicProfile({ viewerId: viewer?._id, isAdmin }));
  return { items, total, page, limit };
}

export async function updateProfile(userId, updates) {
  const allowedFields = [
    'fullName',
    'bio',
    'currentCity',
    'hometown',
    'district',
    'state',
    'country',
    'preferredLanguage',
    'occupation',
    'interests',
    'dateOfBirth',
  ];

  const payload = {};
  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      payload[field] = updates[field];
    }
  }

  const user = await User.findByIdAndUpdate(userId, { $set: payload }, { new: true, runValidators: true });
  if (!user) throw ApiError.notFound('User not found');
  return user.toPublicProfile({ viewerId: user._id });
}

export async function updatePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash +refreshTokens');
  if (!user) throw ApiError.notFound('User not found');

  const valid = await user.comparePassword(currentPassword);
  if (!valid) {
    throw ApiError.badRequest('Current password is incorrect');
  }

  user.passwordHash = await User.hashPassword(newPassword);
  user.refreshTokens = [];
  await user.save();

  return { message: 'Password updated successfully' };
}

export async function updatePrivacy(userId, privacyUpdates) {
  const setObj = {};
  for (const [k, v] of Object.entries(privacyUpdates)) {
    setObj[`privacy.${k}`] = Boolean(v);
  }
  const user = await User.findByIdAndUpdate(userId, { $set: setObj }, { new: true });
  if (!user) throw ApiError.notFound('User not found');
  return user.toPublicProfile({ viewerId: user._id });
}

export async function updateNotificationPreferences(userId, prefUpdates) {
  const setObj = {};
  for (const [k, v] of Object.entries(prefUpdates)) {
    setObj[`notificationPreferences.${k}`] = Boolean(v);
  }
  const user = await User.findByIdAndUpdate(userId, { $set: setObj }, { new: true });
  if (!user) throw ApiError.notFound('User not found');
  return user.toPublicProfile({ viewerId: user._id });
}

export async function uploadAvatar(userId, file) {
  if (!file) throw ApiError.badRequest('Image file is required');

  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');

  const uploaded = await uploadImageBuffer(file.buffer, {
    folder: 'avatars',
    mimetype: file.mimetype,
  });

  if (user.profileImage?.publicId) {
    await deleteImageByPublicId(user.profileImage.publicId);
  }

  user.profileImage = uploaded;
  await user.save();

  return user.toPublicProfile({ viewerId: user._id });
}

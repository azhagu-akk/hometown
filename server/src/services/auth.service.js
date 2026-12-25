import { User } from '../models/index.js';
import { ACCOUNT_STATUS, ROLES } from '../constants/enums.js';
import { ApiError } from '../utils/ApiError.js';
import {
  generateRandomToken,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens.js';
import { buildEmailTemplate, sendEmail } from '../utils/email.js';
import { env } from '../config/env.js';
import { logActivity } from './activityLog.service.js';

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

async function issueTokens(user) {
  const payload = { sub: String(user._id), role: user.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  const tokenHash = hashToken(refreshToken);
  const now = new Date();
  const validExisting = (user.refreshTokens || [])
    .filter((t) => t.expiresAt > now)
    .slice(-4);

  validExisting.push({
    tokenHash,
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });

  await User.updateOne({ _id: user._id }, { $set: { refreshTokens: validExisting, lastActiveAt: now } });

  return { accessToken, refreshToken };
}

export async function registerUser(data, req) {
  const existing = await User.findOne({
    $or: [{ email: data.email.toLowerCase() }, { username: data.username.toLowerCase() }],
  });
  if (existing) {
    if (existing.email === data.email.toLowerCase()) {
      throw ApiError.conflict('An account with this email already exists');
    }
    throw ApiError.conflict('This username is already taken');
  }

  const passwordHash = await User.hashPassword(data.password);
  const verificationToken = generateRandomToken(24);

  const user = await User.create({
    fullName: data.fullName,
    username: data.username.toLowerCase(),
    email: data.email.toLowerCase(),
    passwordHash,
    hometown: data.hometown || '',
    currentCity: data.currentCity || '',
    state: data.state || '',
    country: data.country || 'India',
    role: ROLES.USER,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
    emailVerificationTokenHash: hashToken(verificationToken),
    emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const tokens = await issueTokens(user);

  const verifyUrl = `${env.CLIENT_URL.replace(/\/+$/, '')}/verify-email?token=${verificationToken}`;
  await sendEmail({
    to: user.email,
    toName: user.fullName,
    subject: 'Verify your Hometown Hub email',
    text: `Welcome to Hometown Hub, ${user.fullName}! Verify your email here: ${verifyUrl}`,
    html: buildEmailTemplate({
      title: 'Verify Your Email Address',
      greeting: `Welcome, ${user.fullName}`,
      message: 'Thanks for joining Hometown Hub! Please verify your email address to unlock your full community profile.',
      actionLabel: 'Verify Email',
      actionUrl: verifyUrl,
      footerNote: 'This verification link expires in 24 hours. If you did not sign up, you can safely ignore this email.',
    }),
  });

  await logActivity({
    actor: user._id,
    action: 'USER_REGISTERED',
    entityType: 'USER',
    entityId: user._id,
    req,
  });

  return {
    user: user.toPublicProfile({ viewerId: user._id }),
    ...tokens,
  };
}

export async function loginUser({ email, password }, req) {
  const user = await User.findOne({ email: email.toLowerCase(), isDeleted: false }).select(
    '+passwordHash +refreshTokens'
  );
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
    throw ApiError.forbidden('Your account has been suspended. Please contact platform administrators.');
  }

  const tokens = await issueTokens(user);

  await logActivity({
    actor: user._id,
    action: 'USER_LOGIN',
    entityType: 'USER',
    entityId: user._id,
    req,
  });

  return {
    user: user.toPublicProfile({ viewerId: user._id }),
    ...tokens,
  };
}

export async function refreshAuthToken(refreshToken) {
  if (!refreshToken) {
    throw ApiError.unauthorized('Refresh token missing');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.sub).select('+refreshTokens');
  if (!user || user.isDeleted) {
    throw ApiError.unauthorized('Account not found');
  }
  if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
    throw ApiError.forbidden('Your account has been suspended');
  }

  const incomingHash = hashToken(refreshToken);
  const now = new Date();
  const matched = (user.refreshTokens || []).find(
    (entry) => entry.tokenHash === incomingHash && entry.expiresAt > now
  );

  if (!matched) {
    // Possible refresh token reuse — invalidate existing sessions for safety
    await User.updateOne({ _id: user._id }, { $set: { refreshTokens: [] } });
    throw ApiError.unauthorized('Refresh token revoked or reused. Please log in again.');
  }

  // Rotate refresh token
  user.refreshTokens = user.refreshTokens.filter((entry) => entry.tokenHash !== incomingHash);
  const tokens = await issueTokens(user);

  return {
    user: user.toPublicProfile({ viewerId: user._id }),
    ...tokens,
  };
}

export async function logoutUser(userId, refreshToken) {
  if (!userId) return;
  if (refreshToken) {
    const incomingHash = hashToken(refreshToken);
    await User.updateOne(
      { _id: userId },
      { $pull: { refreshTokens: { tokenHash: incomingHash } } }
    );
  } else {
    await User.updateOne({ _id: userId }, { $set: { refreshTokens: [] } });
  }
}

export async function forgotPassword(email) {
  const user = await User.findOne({ email: email.toLowerCase(), isDeleted: false });
  // Always return neutral response to prevent email enumeration
  if (!user) {
    return { message: 'If an account exists for that email, a password reset link has been sent.' };
  }

  const rawToken = generateRandomToken(24);
  user.passwordResetTokenHash = hashToken(rawToken);
  user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  const resetUrl = `${env.CLIENT_URL.replace(/\/+$/, '')}/reset-password?token=${rawToken}`;
  await sendEmail({
    to: user.email,
    toName: user.fullName,
    subject: 'Reset your Hometown Hub password',
    text: `Reset your password within 1 hour: ${resetUrl}`,
    html: buildEmailTemplate({
      title: 'Reset Your Password',
      greeting: `Hi ${user.fullName}`,
      message: 'We received a request to reset your Hometown Hub password. Click the button below within 1 hour to choose a new password.',
      actionLabel: 'Reset Password',
      actionUrl: resetUrl,
      footerNote: 'If you did not request a password reset, you can safely ignore this email.',
    }),
  });

  return {
    message: 'If an account exists for that email, a password reset link has been sent.',
    ...(env.isDev || env.isTest ? { devResetToken: rawToken } : {}),
  };
}

export async function resetPassword({ token, password }) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpires: { $gt: new Date() },
    isDeleted: false,
  }).select('+passwordHash +refreshTokens');

  if (!user) {
    throw ApiError.badRequest('Invalid or expired password reset token');
  }

  user.passwordHash = await User.hashPassword(password);
  user.passwordResetTokenHash = null;
  user.passwordResetExpires = null;
  user.refreshTokens = [];
  await user.save();

  return { message: 'Password reset successful. Please log in with your new password.' };
}

export async function verifyEmail(token) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpires: { $gt: new Date() },
    isDeleted: false,
  });

  if (!user) {
    throw ApiError.badRequest('Invalid or expired email verification token');
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpires = null;
  await user.save();

  return { message: 'Email verified successfully' };
}

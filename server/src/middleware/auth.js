import { User } from '../models/index.js';
import { ACCOUNT_STATUS } from '../constants/enums.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/tokens.js';

function extractAccessToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies?.accessToken) {
    return req.cookies.accessToken;
  }
  return null;
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractAccessToken(req);
  if (!token) {
    throw ApiError.unauthorized('Authentication required. Please log in.');
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Access token expired', null, 'TOKEN_EXPIRED');
    }
    throw ApiError.unauthorized('Invalid authentication token');
  }

  const user = await User.findById(decoded.sub);
  if (!user || user.isDeleted) {
    throw ApiError.unauthorized('Account not found or removed');
  }

  if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
    throw ApiError.forbidden('Your account has been suspended. Please contact support.');
  }

  req.user = user;
  req.userId = String(user._id);

  // Throttled activity heartbeat (update at most once every 5 minutes)
  const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
  if (!user.lastActiveAt || user.lastActiveAt.getTime() < fiveMinutesAgo) {
    User.updateOne({ _id: user._id }, { $set: { lastActiveAt: new Date() } }).catch(() => {});
  }

  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractAccessToken(req);
  if (!token) {
    return next();
  }
  try {
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.sub);
    if (user && !user.isDeleted && user.accountStatus === ACCOUNT_STATUS.ACTIVE) {
      req.user = user;
      req.userId = String(user._id);
    }
  } catch {
    // Ignore invalid/expired token for optional auth routes
  }
  next();
});

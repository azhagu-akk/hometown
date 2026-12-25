import * as authService from '../services/auth.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { clearAuthCookies, setAuthCookies } from '../utils/tokens.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body, req);
  setAuthCookies(res, { accessToken: result.accessToken, refreshToken: result.refreshToken });
  return ApiResponse.created(res, {
    message: 'Account created successfully',
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body, req);
  setAuthCookies(res, { accessToken: result.accessToken, refreshToken: result.refreshToken });
  return ApiResponse.success(res, {
    message: 'Logged in successfully',
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;
  await authService.logoutUser(req.user?._id, refreshToken);
  clearAuthCookies(res);
  return ApiResponse.success(res, { message: 'Logged out successfully' });
});

export const refresh = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.refreshToken || req.body?.refreshToken;
  const result = await authService.refreshAuthToken(incomingToken);
  setAuthCookies(res, { accessToken: result.accessToken, refreshToken: result.refreshToken });
  return ApiResponse.success(res, {
    message: 'Token refreshed',
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body.email);
  return ApiResponse.success(res, { message: result.message, data: result });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body);
  clearAuthCookies(res);
  return ApiResponse.success(res, { message: result.message });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const result = await authService.verifyEmail(req.body.token);
  return ApiResponse.success(res, { message: result.message });
});

export const getMe = asyncHandler(async (req, res) => {
  return ApiResponse.success(res, {
    data: req.user.toPublicProfile({ viewerId: req.user._id }),
  });
});

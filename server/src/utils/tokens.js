import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env.js';

export function signAccessToken(payload) {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });
}

export function signRefreshToken(payload) {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET);
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function getCookieOptions({ maxAgeMs } = {}) {
  const options = {
    httpOnly: true,
    secure: env.isProd || env.COOKIE_SECURE,
    sameSite: env.isProd && env.COOKIE_SAME_SITE === 'lax' ? 'none' : env.COOKIE_SAME_SITE,
    path: '/',
  };
  if (env.COOKIE_DOMAIN) {
    options.domain = env.COOKIE_DOMAIN;
  }
  if (maxAgeMs) {
    options.maxAge = maxAgeMs;
  }
  return options;
}

export function setAuthCookies(res, { accessToken, refreshToken }) {
  // Session cookies (no maxAge) so closing the browser automatically clears auth cookies
  res.cookie('accessToken', accessToken, getCookieOptions());
  res.cookie('refreshToken', refreshToken, getCookieOptions());
}

export function clearAuthCookies(res) {
  const opts = getCookieOptions();
  res.clearCookie('accessToken', opts);
  res.clearCookie('refreshToken', opts);
}

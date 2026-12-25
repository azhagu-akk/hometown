import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;
  let code = err.code || 'INTERNAL_ERROR';

  // Mongoose CastError (invalid ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier for ${err.path}`;
    code = 'INVALID_ID';
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || {});
    message = fields.length
      ? `A record with this ${fields.join(', ')} already exists`
      : 'Duplicate value violates unique constraint';
    code = 'DUPLICATE_KEY';
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Database validation failed';
    code = 'VALIDATION_ERROR';
    details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // Multer file upload errors
  if (err.name === 'MulterError') {
    statusCode = 400;
    code = 'UPLOAD_ERROR';
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = `File exceeds maximum allowed size of ${env.MAX_FILE_SIZE_MB}MB`;
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = `Too many files uploaded (max ${env.MAX_FILES_PER_POST})`;
    } else {
      message = err.message;
    }
  }

  // CORS error
  if (message.includes('not allowed by CORS')) {
    statusCode = 403;
    code = 'CORS_FORBIDDEN';
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
    code = 'INVALID_TOKEN';
  }

  if (statusCode >= 500) {
    logger.error(`[${req.method} ${req.originalUrl}]`, err.stack || err.message);
  }

  const response = {
    success: false,
    message: env.isProd && statusCode >= 500 ? 'Something went wrong. Please try again later.' : message,
    code,
  };

  if (details) {
    response.details = details;
  }

  if (!env.isProd && statusCode >= 500) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

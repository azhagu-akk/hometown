import multer from 'multer';
import path from 'path';
import { ALLOWED_IMAGE_MIMES } from '../constants/enums.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

const storage = multer.memoryStorage();

function imageFileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
    return cb(ApiError.badRequest('Only JPEG, PNG, WebP, and GIF images are allowed'));
  }
  return cb(null, true);
}

export const uploadSingleImage = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: 1,
  },
}).single('image');

export const uploadPostImages = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: env.MAX_FILES_PER_POST,
  },
}).array('images', env.MAX_FILES_PER_POST);

export const uploadCommunityMedia = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: 2,
  },
}).fields([
  { name: 'coverImage', maxCount: 1 },
  { name: 'profileImage', maxCount: 1 },
]);

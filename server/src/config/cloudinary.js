import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

if (env.cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export async function uploadImageBuffer(buffer, { folder = 'general', mimetype = 'image/jpeg' } = {}) {
  if (!buffer) {
    throw ApiError.badRequest('No image buffer provided');
  }

  if (!env.cloudinaryConfigured) {
    if (env.isProd) {
      throw ApiError.internal('Cloudinary is not configured in production environment');
    }
    const base64 = buffer.toString('base64');
    return {
      url: `data:${mimetype};base64,${base64}`,
      publicId: `local_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    };
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `${env.CLOUDINARY_FOLDER}/${folder}`,
        resource_type: 'image',
        transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto:good', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) {
          logger.error('Cloudinary upload failed:', error.message);
          if (error.http_code === 403 || String(error.message || '').includes('403')) {
            return reject(
              ApiError.internal(
                'Cloudinary rejected the upload (403 Forbidden): this API key lacks upload/create permissions or your Cloudinary account needs verification. Check Cloudinary Console → Settings → API Keys / Security.'
              )
            );
          }
          return reject(ApiError.internal(`Image upload failed: ${error.message || 'storage error'}`));
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    uploadStream.end(buffer);
  });
}

export async function deleteImageByPublicId(publicId) {
  if (!publicId || publicId.startsWith('local_') || !env.cloudinaryConfigured) {
    return false;
  }
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    return true;
  } catch (err) {
    logger.warn(`Failed to delete Cloudinary asset ${publicId}:`, err.message);
    return false;
  }
}

export { cloudinary };

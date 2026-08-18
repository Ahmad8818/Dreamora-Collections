import type { UploadApiResponse } from 'cloudinary';
import { cloudinary } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../config/logger.js';

/**
 * Single reusable Cloudinary upload service, shared by every domain that
 * stores images (products, categories, variants, hero slides, payment QR
 * codes, review images — CLAUDE.md §48). Multer keeps the file in memory
 * (middleware/upload.ts) and we stream that buffer straight to Cloudinary;
 * only the resulting `secure_url` is ever persisted — no binary image data
 * is stored in MongoDB.
 */

/** Cloudinary folders are constrained to this allowlist so a request can
 * never inject an arbitrary destination path. */
export const UPLOAD_FOLDERS = [
  'products',
  'categories',
  'variants',
  'hero',
  'payment',
  'reviews',
] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

const ROOT_FOLDER = 'dreamora';

export interface UploadedImage {
  url: string;
  publicId: string;
}

/**
 * Cloudinary is optional at boot (env vars default to ''), so the server
 * still runs without it — but an actual upload cannot silently succeed.
 * If a caller tries to upload while it's unconfigured we fail loudly with
 * a clear message instead of persisting a broken/empty URL.
 */
export function isCloudinaryConfigured(): boolean {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET,
  );
}

function streamUpload(buffer: Buffer, folder: string): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image' },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error('Empty response from Cloudinary'));
          return;
        }
        resolve(result);
      },
    );
    stream.end(buffer);
  });
}

/**
 * Uploads a single validated image buffer (already MIME/size-checked by
 * middleware/upload.ts) and returns its Cloudinary secure_url + public id.
 */
export async function uploadImage(
  file: Express.Multer.File,
  folder: UploadFolder,
): Promise<UploadedImage> {
  if (!isCloudinaryConfigured()) {
    throw ApiError.internal(
      'Image uploads are not configured on the server. Set CLOUDINARY_* environment variables.',
    );
  }

  try {
    const result = await streamUpload(file.buffer, `${ROOT_FOLDER}/${folder}`);
    return { url: result.secure_url, publicId: result.public_id };
  } catch (err) {
    logger.error({ err }, 'Cloudinary upload failed');
    throw ApiError.internal('Image upload failed. Please try again.');
  }
}

/**
 * Best-effort deletion of a previously uploaded image (e.g. when replacing
 * a product image). Never throws — an orphaned Cloudinary asset is a minor
 * housekeeping issue, not a reason to fail the request that triggered it.
 */
export async function deleteImage(publicId: string): Promise<void> {
  if (!isCloudinaryConfigured() || !publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    logger.warn({ err, publicId }, 'Cloudinary delete failed (ignored)');
  }
}

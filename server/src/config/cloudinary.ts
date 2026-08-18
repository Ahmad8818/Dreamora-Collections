import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

/**
 * Single configured Cloudinary client, imported wherever an upload
 * service needs it (product images, category images, hero slides,
 * payment QR codes, review images — CLAUDE.md §48). No image binary is
 * ever stored in MongoDB; only the resulting secure_url.
 */
cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
});

export { cloudinary };

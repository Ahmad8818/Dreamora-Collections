import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

/**
 * Multer configured for in-memory storage (buffers, not disk) — the
 * upload service (added per-domain from Phase 4 onward) streams the
 * buffer straight to Cloudinary and discards it. Validates MIME type and
 * size before the file ever reaches a route handler (CLAUDE.md §48/§53).
 *
 * Usage: router.post('/', upload.single('image'), controller)
 */
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(ApiError.badRequest(`Unsupported file type: ${file.mimetype}. Use JPEG, PNG, or WebP.`));
      return;
    }
    cb(null, true);
  },
});

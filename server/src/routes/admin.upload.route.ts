import { Router } from 'express';
import { upload } from '../middleware/upload.js';
import * as uploadController from '../controllers/upload.controller.js';

/**
 * Mounted under /api/admin/uploads — the whole /admin namespace is already
 * guarded by authenticate + authorizeRoles('admin') in routes/index.ts, so
 * these do not repeat the auth middleware. `upload.single('image')` runs
 * Multer's in-memory MIME/size validation before the controller.
 */
export const adminUploadRouter = Router();

adminUploadRouter.post('/image', upload.single('image'), uploadController.uploadSingleImage);

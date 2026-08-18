import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendCreated } from '../utils/apiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import {
  uploadImage,
  UPLOAD_FOLDERS,
  type UploadFolder,
} from '../services/upload.service.js';

/**
 * Generic admin image-upload endpoint reused by every catalog/marketing
 * domain. The admin uploads a file, gets back a Cloudinary `url`, and
 * includes that url in the subsequent create/update payload — decoupling
 * binary upload from entity CRUD (CLAUDE.md §48). `folder` is validated
 * against the allowlist in upload.service.ts.
 */
export const uploadSingleImage = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw ApiError.badRequest('No image provided. Send a file in the "image" field.');
  }

  const folder = (req.body?.folder ?? req.query?.folder) as string | undefined;
  if (!folder || !UPLOAD_FOLDERS.includes(folder as UploadFolder)) {
    throw ApiError.badRequest(
      `Invalid or missing "folder". Allowed values: ${UPLOAD_FOLDERS.join(', ')}.`,
    );
  }

  const result = await uploadImage(req.file, folder as UploadFolder);
  sendCreated(res, result, 'Image uploaded.');
});

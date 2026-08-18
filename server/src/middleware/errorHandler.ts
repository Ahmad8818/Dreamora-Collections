import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { MulterError } from 'multer';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../config/logger.js';
import { isProduction } from '../config/env.js';

/**
 * Centralized error handler — the single place that turns any thrown error
 * into the standard { success: false, message, errors } response shape.
 * Never exposes stack traces or raw database error details to the client
 * (CLAUDE.md §20 Security Strategy / §54 Error Handling).
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  if (err instanceof ApiError) {
    if (!err.isOperational || err.statusCode >= 500) {
      logger.error({ err, path: req.originalUrl }, err.message);
    }
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errors: err.errors,
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: err.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  // Multer surfaces upload problems (oversized file, unexpected field) as
  // MulterError — turn them into a clean 400 instead of a generic 500.
  if (err instanceof MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Image is too large. Maximum size is 5MB.'
        : `Upload error: ${err.message}`;
    res.status(400).json({ success: false, message, errors: [] });
    return;
  }

  logger.error({ err, path: req.originalUrl }, 'Unhandled error');
  res.status(500).json({
    success: false,
    message: isProduction ? 'Something went wrong' : String(err),
    errors: [],
  });
}

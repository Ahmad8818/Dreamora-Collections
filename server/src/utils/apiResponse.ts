import type { Response } from 'express';

/**
 * Every successful response goes through one of these two helpers instead
 * of controllers hand-writing `res.json({...})` with slightly different
 * shapes each time. Matches the ApiSuccessResponse envelope in
 * @dreamora/shared and CLAUDE.md §9.
 */
export function sendSuccess<T>(
  res: Response,
  data: T,
  message?: string,
  statusCode = 200,
): void {
  res.status(statusCode).json({ success: true, data, ...(message ? { message } : {}) });
}

export function sendCreated<T>(res: Response, data: T, message?: string): void {
  sendSuccess(res, data, message, 201);
}

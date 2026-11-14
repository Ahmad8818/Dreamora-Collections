import type { Response } from 'express';
import { serialize } from './serialize.js';

/**
 * Every successful response goes through one of these two helpers instead
 * of controllers hand-writing `res.json({...})` with slightly different
 * shapes each time. Matches the ApiSuccessResponse envelope in
 * @dreamora/shared and CLAUDE.md §9.
 *
 * `data` is passed through `serialize` so the `{ id: string }` contract holds
 * for EVERY endpoint: read paths use `.lean()` (which returns `_id`/`__v` and
 * skips the model's toJSON transform), writes use `.toJSON()` (which returns
 * `id`). Normalizing here — the single choke point all responses funnel
 * through — keeps the two from drifting and covers future endpoints for free.
 */
export function sendSuccess<T>(
  res: Response,
  data: T,
  message?: string,
  statusCode = 200,
): void {
  res.status(statusCode).json({ success: true, data: serialize(data), ...(message ? { message } : {}) });
}

export function sendCreated<T>(res: Response, data: T, message?: string): void {
  sendSuccess(res, data, message, 201);
}

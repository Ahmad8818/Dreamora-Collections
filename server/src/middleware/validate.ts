import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';

/**
 * Zod validation middleware factory. The same Zod schemas defined in
 * @dreamora/shared (or locally under server/src/validations for
 * server-only rules) are used here as the AUTHORITATIVE check — frontend
 * validation with the same schema is for UX only (CLAUDE.md §21).
 *
 * Usage: router.post('/', validate({ body: createProductSchema }), controller)
 * Thrown ZodErrors are caught by asyncHandler and formatted by
 * middleware/errorHandler.ts into the standard error envelope.
 */
interface ValidationTargets {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

export function validate(targets: ValidationTargets) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (targets.body) req.body = targets.body.parse(req.body);
    if (targets.params) req.params = targets.params.parse(req.params) as typeof req.params;
    if (targets.query) req.query = targets.query.parse(req.query) as typeof req.query;
    next();
  };
}

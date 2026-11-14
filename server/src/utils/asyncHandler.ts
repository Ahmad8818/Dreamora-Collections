import type { NextFunction, Request, RequestHandler, Response } from 'express';

/**
 * Wraps an async controller so a rejected promise is forwarded to Express's
 * error-handling middleware instead of crashing the process. Avoids
 * repeating try/catch in every controller.
 *
 * Generic over the four Express request type params so a controller typed as
 * `Request<{ id: string }>` (route params validated by the shared Zod
 * idParamSchema) keeps that typing through the wrapper — the returned
 * handler is `RequestHandler<{ id: string }>`, which the router's `/:id`
 * route matches exactly. Without the generics the wrapper would widen every
 * controller back to `ParamsDictionary` and `req.params.id` would be
 * `string | undefined`.
 *
 * The generic defaults mirror Express's own (`ParamsDictionary` is an alias
 * for `Record<string, string>`) but are effectively cosmetic: every
 * controller annotates its `req`, so P/ResBody/ReqBody/ReqQuery are always
 * inferred from the call site. Defining them locally avoids importing from
 * `express-serve-static-core`, which pnpm does not expose as a directly
 * resolvable module.
 */
export function asyncHandler<
  P = Record<string, string>,
  ResBody = unknown,
  ReqBody = unknown,
  ReqQuery = Record<string, unknown>,
>(
  fn: (
    req: Request<P, ResBody, ReqBody, ReqQuery>,
    res: Response<ResBody>,
    next: NextFunction,
  ) => Promise<unknown>,
): RequestHandler<P, ResBody, ReqBody, ReqQuery> {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

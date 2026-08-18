import type { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Verifies the access token from `Authorization: Bearer <token>` and
 * attaches `req.user`. Separate from `authorizeRoles` below so routes can
 * require "logged in" without necessarily requiring a specific role
 * (CLAUDE.md §52 — separate customer/admin protection middleware).
 */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next(ApiError.unauthorized('Authentication required.'));
    return;
  }

  const token = header.slice('Bearer '.length);
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    next(ApiError.unauthorized('Invalid or expired token.'));
  }
}

/**
 * Role guard — use AFTER `authenticate`. Even with a single admin user
 * (CLAUDE.md §45), every admin route is still protected by real JWT
 * verification and an explicit role check — never by trusting frontend
 * route guards alone (CLAUDE.md §68).
 */
export function authorizeRoles(...roles: Array<'customer' | 'admin'>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      next(ApiError.forbidden('You do not have permission to perform this action.'));
      return;
    }
    next();
  };
}

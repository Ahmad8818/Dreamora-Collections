import type { Response } from 'express';
import { isProduction } from '../config/env.js';

const REFRESH_COOKIE_NAME = 'refreshToken';
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * The refresh token is the one credential that ever touches a cookie —
 * HTTP-only (unreachable from JS, blocks XSS token theft), signed
 * (tamper-evident via COOKIE_SECRET), `secure` in production (HTTPS
 * only), `sameSite: 'lax'` (sent on top-level navigation, blocks most
 * CSRF vectors for a cookie that isn't auto-attached to cross-site
 * requests in a way that matters here since it's not used for state-
 * changing GETs). See DOCS/AUTHENTICATION.md.
 */
export function setRefreshTokenCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProduction,
    signed: true,
    sameSite: 'lax',
    maxAge: THIRTY_DAYS_MS,
    path: '/api/auth',
  });
}

export function clearRefreshTokenCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
}

export { REFRESH_COOKIE_NAME };

import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Access tokens are short-lived and returned in the JSON response body —
 * the frontend holds them in memory and attaches them as
 * `Authorization: Bearer <token>`. Refresh tokens are long-lived and only
 * ever travel in an HTTP-only secure cookie (see utils/cookies.ts).
 * See DOCS/AUTHENTICATION.md for the full rotation/invalidation strategy.
 */
export interface AccessTokenPayload {
  sub: string; // user id
  role: 'customer' | 'admin';
}

export interface RefreshTokenPayload {
  sub: string; // user id
  tokenVersion: number;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  } as jwt.SignOptions);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

export function signRefreshToken(payload: RefreshTokenPayload): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  } as jwt.SignOptions);
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as RefreshTokenPayload;
}

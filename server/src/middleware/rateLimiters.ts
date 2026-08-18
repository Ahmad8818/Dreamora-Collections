import rateLimit from 'express-rate-limit';

/**
 * Stricter limiter for auth endpoints (register/login) than the global
 * app-wide limiter in app.ts — brute-force/credential-stuffing protection
 * (CLAUDE.md §24 account security, §53).
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please try again later.', errors: [] },
});

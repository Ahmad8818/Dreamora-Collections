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

/**
 * Light limiter for order creation (checkout). Each successful order decrements
 * stock inside a transaction, so this caps how fast a single client can spend
 * that work — abuse/stock-thrash protection, not a normal-usage constraint.
 */
export const checkoutLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  // Disabled under the automated test environment so the E2E suite is
  // deterministic and re-runnable; fully active in development and production.
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many checkout attempts. Please slow down and try again.',
    errors: [],
  },
});

/**
 * Augments Express's Request type with the authenticated user, populated
 * by the auth middleware built in Phase 3. Declared now so every route
 * added from here on can be typed correctly without redeclaring this
 * shape per file.
 *
 * We augment the global `Express.Request` namespace (the form @types/express
 * documents) rather than `declare module 'express-serve-static-core'` — the
 * latter did not merge reliably under `moduleResolution: "Bundler"`.
 */
import 'express';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: 'customer' | 'admin';
      };
    }
  }
}

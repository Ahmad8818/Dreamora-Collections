import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { validateCartSchema } from '@dreamora/shared';
import * as cartController from '../controllers/cart.controller.js';

/**
 * Public cart routes, mounted at /api/cart. The cart is stateless and
 * guest-accessible (CLAUDE.md §2, §13) — no auth. `POST /validate` re-prices
 * and availability-checks a client-owned cart against the database; it never
 * reserves stock and never 400s on an unavailable line (those come back
 * flagged so the cart page can show what changed).
 */
export const cartRouter = Router();

cartRouter.post(
  '/validate',
  validate({ body: validateCartSchema }),
  cartController.validateCart,
);

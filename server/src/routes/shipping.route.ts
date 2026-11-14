import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { shippingQuoteQuerySchema } from '@dreamora/shared';
import * as shippingController from '../controllers/shipping.controller.js';

/**
 * Public shipping routes, mounted at /api/shipping. Guest browsing needs no
 * auth (CLAUDE.md §11) — the storefront asks for a shipping quote so it can
 * show a charge before checkout. `city` is optional; with no/unknown city the
 * server returns the store default. The server is the sole authority on the
 * amount (CLAUDE.md §14) — this is a read, never a client-supplied total.
 */
export const shippingRouter = Router();

shippingRouter.get(
  '/quote',
  validate({ query: shippingQuoteQuerySchema }),
  shippingController.getQuote,
);

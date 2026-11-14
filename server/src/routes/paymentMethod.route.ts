import { Router } from 'express';
import * as paymentMethodController from '../controllers/paymentMethod.controller.js';

/**
 * Public payment-method routes, mounted at /api/payment-methods. Guest
 * browsing needs no auth (CLAUDE.md §11) — the storefront lists the enabled
 * methods (with the account details a customer needs to pay) at checkout.
 * Read-only and active-only.
 */
export const paymentMethodRouter = Router();

paymentMethodRouter.get('/', paymentMethodController.listPublic);

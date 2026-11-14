import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { upload } from '../middleware/upload.js';
import { checkoutLimiter } from '../middleware/rateLimiters.js';
import {
  createOrderSchema,
  orderListQuerySchema,
  cancelOrderSchema,
  submitPaymentProofSchema,
  idParamSchema,
} from '@dreamora/shared';
import * as orderController from '../controllers/order.controller.js';

/**
 * Customer order routes, mounted at /api/orders. Auth is required (checkout is
 * the point where CLAUDE.md §2/§8 require an account) — every route runs
 * `authenticate` + `authorizeRoles('customer')`. Admin order management is a
 * separate namespace in Phase 10. `POST /` additionally passes through a light
 * checkout rate limiter to prevent order/stock-decrement spam.
 */
export const orderRouter = Router();

orderRouter.use(authenticate, authorizeRoles('customer'));

orderRouter.post(
  '/',
  checkoutLimiter,
  validate({ body: createOrderSchema }),
  orderController.createOrder,
);

orderRouter.get('/', validate({ query: orderListQuerySchema }), orderController.listMine);

orderRouter.get('/:id', validate({ params: idParamSchema }), orderController.getMine);

orderRouter.post(
  '/:id/cancel',
  validate({ params: idParamSchema, body: cancelOrderSchema }),
  orderController.cancelMine,
);

// Manual payment proof: a screenshot file rides this one multipart request
// (no general customer upload endpoint). Multer MUST run before `validate`,
// which reassigns req.body from the parsed multipart text fields.
orderRouter.post(
  '/:id/payment-proof',
  upload.single('screenshot'),
  validate({ params: idParamSchema, body: submitPaymentProofSchema }),
  orderController.submitPaymentProof,
);

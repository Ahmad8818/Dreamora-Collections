import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import {
  createPaymentMethodSchema,
  updatePaymentMethodSchema,
  reorderPaymentMethodsSchema,
  idParamSchema,
} from '@dreamora/shared';
import * as paymentMethodController from '../controllers/paymentMethod.controller.js';

/**
 * Admin payment-method configuration, mounted at /api/admin/payment-methods.
 * The whole /admin namespace is guarded once by authenticate +
 * authorizeRoles('admin') in routes/index.ts, so these routes don't repeat it.
 *
 * `/reorder` is declared before `/:id` so the literal path is matched before
 * the id parameter.
 */
export const adminPaymentMethodRouter = Router();

adminPaymentMethodRouter.get('/', paymentMethodController.listAdmin);
adminPaymentMethodRouter.post(
  '/',
  validate({ body: createPaymentMethodSchema }),
  paymentMethodController.create,
);
adminPaymentMethodRouter.patch(
  '/reorder',
  validate({ body: reorderPaymentMethodsSchema }),
  paymentMethodController.reorder,
);
adminPaymentMethodRouter.get(
  '/:id',
  validate({ params: idParamSchema }),
  paymentMethodController.getById,
);
adminPaymentMethodRouter.patch(
  '/:id',
  validate({ params: idParamSchema, body: updatePaymentMethodSchema }),
  paymentMethodController.update,
);
adminPaymentMethodRouter.delete(
  '/:id',
  validate({ params: idParamSchema }),
  paymentMethodController.remove,
);

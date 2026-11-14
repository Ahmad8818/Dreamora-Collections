import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import {
  updateShippingSettingsSchema,
  createShippingRuleSchema,
  updateShippingRuleSchema,
  idParamSchema,
} from '@dreamora/shared';
import * as shippingController from '../controllers/shipping.controller.js';

/**
 * Admin shipping configuration, mounted at /api/admin/shipping. The whole
 * /admin namespace is guarded once by authenticate + authorizeRoles('admin')
 * in routes/index.ts, so these routes don't repeat it.
 *
 * `/settings` is the singleton store default; `/rules` are the per-city
 * overrides. Literal `/settings` and `/rules` paths sit above `/rules/:id`.
 */
export const adminShippingRouter = Router();

// Store default (singleton)
adminShippingRouter.get('/settings', shippingController.getSettings);
adminShippingRouter.patch(
  '/settings',
  validate({ body: updateShippingSettingsSchema }),
  shippingController.updateSettings,
);

// Per-city rules
adminShippingRouter.get('/rules', shippingController.listRules);
adminShippingRouter.post(
  '/rules',
  validate({ body: createShippingRuleSchema }),
  shippingController.createRule,
);
adminShippingRouter.patch(
  '/rules/:id',
  validate({ params: idParamSchema, body: updateShippingRuleSchema }),
  shippingController.updateRule,
);
adminShippingRouter.delete(
  '/rules/:id',
  validate({ params: idParamSchema }),
  shippingController.removeRule,
);

import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createAddressSchema,
  updateAddressSchema,
  idParamSchema,
} from '@dreamora/shared';
import * as addressController from '../controllers/address.controller.js';

/**
 * Customer saved-address routes, mounted at /api/addresses. Like orders, these
 * are customer-only — the router self-guards with `authenticate` +
 * `authorizeRoles('customer')` (so it can be mounted in the public block of
 * routes/index.ts alongside /orders, outside the /admin namespace). Every
 * handler is ownership-scoped in the service (CLAUDE.md §2/§8).
 */
export const addressRouter = Router();

addressRouter.use(authenticate, authorizeRoles('customer'));

addressRouter.get('/', addressController.listMine);

addressRouter.post('/', validate({ body: createAddressSchema }), addressController.create);

addressRouter.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateAddressSchema }),
  addressController.update,
);

addressRouter.delete('/:id', validate({ params: idParamSchema }), addressController.remove);

addressRouter.patch(
  '/:id/default',
  validate({ params: idParamSchema }),
  addressController.setDefault,
);

import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import {
  createVariantSchema,
  updateVariantSchema,
  variantListQuerySchema,
  idParamSchema,
} from '@dreamora/shared';
import * as variantController from '../controllers/variant.controller.js';

/**
 * Admin variant management, mounted at /api/admin/variants. Guarded once by
 * authenticate + authorizeRoles('admin') at the /admin namespace in
 * routes/index.ts.
 *
 * Listing is always scoped to a product via ?productId=. Attribute
 * validation against the product's declared variant groups, SKU/combination
 * uniqueness and startingPrice recompute all live in variant.service.ts.
 */
export const adminVariantRouter = Router();

adminVariantRouter.get(
  '/',
  validate({ query: variantListQuerySchema }),
  variantController.listByProduct,
);
adminVariantRouter.post('/', validate({ body: createVariantSchema }), variantController.create);
adminVariantRouter.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateVariantSchema }),
  variantController.update,
);
adminVariantRouter.delete('/:id', validate({ params: idParamSchema }), variantController.remove);

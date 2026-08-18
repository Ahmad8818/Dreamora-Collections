import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import {
  createProductSchema,
  updateProductSchema,
  adminProductQuerySchema,
  idParamSchema,
} from '@dreamora/shared';
import * as productController from '../controllers/product.controller.js';

/**
 * Admin product management, mounted at /api/admin/products. Guarded once by
 * authenticate + authorizeRoles('admin') at the /admin namespace in
 * routes/index.ts. Admin listing sees all products (active + inactive).
 */
export const adminProductRouter = Router();

adminProductRouter.get(
  '/',
  validate({ query: adminProductQuerySchema }),
  productController.listAdmin,
);
adminProductRouter.post('/', validate({ body: createProductSchema }), productController.create);
adminProductRouter.get('/:id', validate({ params: idParamSchema }), productController.getById);
adminProductRouter.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateProductSchema }),
  productController.update,
);
adminProductRouter.delete('/:id', validate({ params: idParamSchema }), productController.remove);

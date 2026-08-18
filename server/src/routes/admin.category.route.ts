import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import {
  createCategorySchema,
  updateCategorySchema,
  reorderCategoriesSchema,
  idParamSchema,
} from '@dreamora/shared';
import * as categoryController from '../controllers/category.controller.js';

/**
 * Admin category management, mounted at /api/admin/categories. The whole
 * /admin namespace is guarded once by authenticate + authorizeRoles('admin')
 * in routes/index.ts, so these routes don't repeat it.
 *
 * `/reorder` is declared before `/:id` so the literal path is matched
 * before the id parameter.
 */
export const adminCategoryRouter = Router();

adminCategoryRouter.get('/', categoryController.listAdmin);
adminCategoryRouter.post('/', validate({ body: createCategorySchema }), categoryController.create);
adminCategoryRouter.patch(
  '/reorder',
  validate({ body: reorderCategoriesSchema }),
  categoryController.reorder,
);
adminCategoryRouter.get('/:id', validate({ params: idParamSchema }), categoryController.getById);
adminCategoryRouter.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateCategorySchema }),
  categoryController.update,
);
adminCategoryRouter.delete('/:id', validate({ params: idParamSchema }), categoryController.remove);

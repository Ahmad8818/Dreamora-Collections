import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { publicProductQuerySchema, slugParamSchema } from '@dreamora/shared';
import * as productController from '../controllers/product.controller.js';

/**
 * Public product routes, mounted at /api/products. Read-only, active
 * products only. Guest browsing needs no auth (CLAUDE.md §11).
 *  - GET /            paginated list with category/price/search/sort filters
 *  - GET /:slug       product detail with active variants
 */
export const productRouter = Router();

productRouter.get('/', validate({ query: publicProductQuerySchema }), productController.listPublic);
productRouter.get('/:slug', validate({ params: slugParamSchema }), productController.getBySlug);

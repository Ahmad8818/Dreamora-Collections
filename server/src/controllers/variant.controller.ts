import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import * as variantService from '../services/variant.service.js';
import type { VariantListQuery } from '@dreamora/shared';

/**
 * Thin variant controllers. Variants are admin-only; the public storefront
 * receives variants embedded in the product-detail response (see
 * product.service.getPublicProductBySlug), so there is no public variant
 * route. The listing query is validated + coerced by variantListQuerySchema
 * in the router, so `req.query` is cast to the parsed type here.
 */

export const listByProduct = asyncHandler(async (req: Request, res: Response) => {
  const { productId } = req.query as unknown as VariantListQuery;
  const variants = await variantService.listVariantsByProduct(productId);
  sendSuccess(res, variants);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const variant = await variantService.createVariant(req.body);
  sendCreated(res, variant, 'Variant created.');
});

export const update = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    const variant = await variantService.updateVariant(req.params.id, req.body);
    sendSuccess(res, variant, 'Variant updated.');
  },
);

export const remove = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    await variantService.deleteVariant(req.params.id);
    sendSuccess(res, null, 'Variant deleted.');
  },
);

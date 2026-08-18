import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import * as productService from '../services/product.service.js';
import type { PublicProductQuery, AdminProductQuery } from '@dreamora/shared';

/**
 * Thin product controllers. Query params are validated + coerced by the
 * shared publicProductQuerySchema/adminProductQuerySchema in the router,
 * so `req.query` is cast to the parsed type at this trusted boundary.
 */

// ── Public ────────────────────────────────────────────────────────────

export const listPublic = asyncHandler(async (req: Request, res: Response) => {
  const result = await productService.listPublicProducts(
    req.query as unknown as PublicProductQuery,
  );
  sendSuccess(res, result);
});

export const getBySlug = asyncHandler(
  async (req: Request<{ slug: string }>, res: Response) => {
    const product = await productService.getPublicProductBySlug(req.params.slug);
    sendSuccess(res, product);
  },
);

// ── Admin ─────────────────────────────────────────────────────────────

export const listAdmin = asyncHandler(async (req: Request, res: Response) => {
  const result = await productService.listAdminProducts(
    req.query as unknown as AdminProductQuery,
  );
  sendSuccess(res, result);
});

export const getById = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    const product = await productService.getAdminProductById(req.params.id);
    sendSuccess(res, product);
  },
);

export const create = asyncHandler(async (req: Request, res: Response) => {
  const product = await productService.createProduct(req.body);
  sendCreated(res, product, 'Product created.');
});

export const update = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    const product = await productService.updateProduct(req.params.id, req.body);
    sendSuccess(res, product, 'Product updated.');
  },
);

export const remove = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    await productService.deleteProduct(req.params.id);
    sendSuccess(res, null, 'Product deleted.');
  },
);

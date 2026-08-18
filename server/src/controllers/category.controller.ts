import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import * as categoryService from '../services/category.service.js';

/**
 * Thin controllers — parse the request, call the service, shape the
 * response (CLAUDE.md §9). Route params are validated by the shared
 * idParamSchema/slugParamSchema in the router before these run.
 */

// ── Public ────────────────────────────────────────────────────────────

export const listPublic = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await categoryService.listPublicCategories();
  sendSuccess(res, categories);
});

export const getBySlug = asyncHandler(
  async (req: Request<{ slug: string }>, res: Response) => {
    const category = await categoryService.getPublicCategoryBySlug(req.params.slug);
    sendSuccess(res, category);
  },
);

// ── Admin ─────────────────────────────────────────────────────────────

export const listAdmin = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await categoryService.listAdminCategories();
  sendSuccess(res, categories);
});

export const getById = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    const category = await categoryService.getCategoryById(req.params.id);
    sendSuccess(res, category);
  },
);

export const create = asyncHandler(async (req: Request, res: Response) => {
  const category = await categoryService.createCategory(req.body);
  sendCreated(res, category, 'Category created.');
});

export const update = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    const category = await categoryService.updateCategory(req.params.id, req.body);
    sendSuccess(res, category, 'Category updated.');
  },
);

export const remove = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    await categoryService.deleteCategory(req.params.id);
    sendSuccess(res, null, 'Category deleted.');
  },
);

export const reorder = asyncHandler(async (req: Request, res: Response) => {
  const categories = await categoryService.reorderCategories(req.body.items);
  sendSuccess(res, categories, 'Categories reordered.');
});

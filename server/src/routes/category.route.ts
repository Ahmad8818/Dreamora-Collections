import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { slugParamSchema } from '@dreamora/shared';
import * as categoryController from '../controllers/category.controller.js';

/**
 * Public category routes, mounted at /api/categories. Guest browsing needs
 * no auth (CLAUDE.md §11) — these are read-only and only ever return
 * active categories.
 */
export const categoryRouter = Router();

categoryRouter.get('/', categoryController.listPublic);
categoryRouter.get('/:slug', validate({ params: slugParamSchema }), categoryController.getBySlug);

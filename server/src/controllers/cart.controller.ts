import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as cartService from '../services/cart.service.js';
import type { ValidateCartInput } from '@dreamora/shared';

/**
 * Thin cart controller (CLAUDE.md §9). The body is validated by
 * `validateCartSchema` in the router, so `req.body` is the parsed input type.
 */
export const validateCart = asyncHandler(async (req: Request, res: Response) => {
  const input = req.body as ValidateCartInput;
  const result = await cartService.validateCart(input);
  sendSuccess(res, result);
});

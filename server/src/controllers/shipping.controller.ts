import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import * as shippingService from '../services/shipping.service.js';
import type { ShippingQuoteQuery } from '@dreamora/shared';

/**
 * Thin shipping controllers (CLAUDE.md §9, §14). The quote query is validated
 * + coerced by shippingQuoteQuerySchema in the router, so `req.query` is cast
 * to the parsed type at this trusted boundary.
 */

// ── Public ────────────────────────────────────────────────────────────

export const getQuote = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as ShippingQuoteQuery;
  const quote = await shippingService.resolveShippingCharge(query.city);
  sendSuccess(res, quote);
});

// ── Admin: store default ──────────────────────────────────────────────

export const getSettings = asyncHandler(async (_req: Request, res: Response) => {
  const settings = await shippingService.getShippingSettings();
  sendSuccess(res, settings);
});

export const updateSettings = asyncHandler(async (req: Request, res: Response) => {
  const settings = await shippingService.updateShippingSettings(req.body);
  sendSuccess(res, settings, 'Shipping settings updated.');
});

// ── Admin: per-city rules ─────────────────────────────────────────────

export const listRules = asyncHandler(async (_req: Request, res: Response) => {
  const rules = await shippingService.listShippingRules();
  sendSuccess(res, rules);
});

export const createRule = asyncHandler(async (req: Request, res: Response) => {
  const rule = await shippingService.createShippingRule(req.body);
  sendCreated(res, rule, 'Shipping rule created.');
});

export const updateRule = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    const rule = await shippingService.updateShippingRule(req.params.id, req.body);
    sendSuccess(res, rule, 'Shipping rule updated.');
  },
);

export const removeRule = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    await shippingService.deleteShippingRule(req.params.id);
    sendSuccess(res, null, 'Shipping rule deleted.');
  },
);

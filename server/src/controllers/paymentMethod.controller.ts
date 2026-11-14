import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import * as paymentMethodService from '../services/paymentMethod.service.js';

/**
 * Thin payment-method controllers (CLAUDE.md §9, §15). Bodies/params are
 * validated by the shared schemas in the router before these run. Public
 * reads intentionally include account details so a customer can pay.
 */

// ── Public ────────────────────────────────────────────────────────────

export const listPublic = asyncHandler(async (_req: Request, res: Response) => {
  const methods = await paymentMethodService.listPublicPaymentMethods();
  sendSuccess(res, methods);
});

// ── Admin ─────────────────────────────────────────────────────────────

export const listAdmin = asyncHandler(async (_req: Request, res: Response) => {
  const methods = await paymentMethodService.listAdminPaymentMethods();
  sendSuccess(res, methods);
});

export const getById = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    const method = await paymentMethodService.getPaymentMethodById(req.params.id);
    sendSuccess(res, method);
  },
);

export const create = asyncHandler(async (req: Request, res: Response) => {
  const method = await paymentMethodService.createPaymentMethod(req.body);
  sendCreated(res, method, 'Payment method created.');
});

export const update = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    const method = await paymentMethodService.updatePaymentMethod(req.params.id, req.body);
    sendSuccess(res, method, 'Payment method updated.');
  },
);

export const remove = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    await paymentMethodService.deletePaymentMethod(req.params.id);
    sendSuccess(res, null, 'Payment method deleted.');
  },
);

export const reorder = asyncHandler(async (req: Request, res: Response) => {
  const methods = await paymentMethodService.reorderPaymentMethods(req.body.items);
  sendSuccess(res, methods, 'Payment methods reordered.');
});

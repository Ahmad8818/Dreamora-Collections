import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import * as orderService from '../services/order.service.js';
import type {
  CreateOrderInput,
  OrderListQuery,
  CancelOrderInput,
  SubmitPaymentProofInput,
} from '@dreamora/shared';

/**
 * Thin customer order controller (CLAUDE.md §9). Every route is already
 * behind `authenticate` + `authorizeRoles('customer')`, so `req.user` is a
 * logged-in customer; we still guard it explicitly to keep the types honest
 * (mirrors auth.controller.ts). All order ops are OWNERSHIP-SCOPED in the
 * service — a customer can only ever read or cancel their own orders.
 */

export const createOrder = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized('Authentication required.');
  const order = await orderService.createOrder(req.user.id, req.body as CreateOrderInput);
  sendCreated(res, order, 'Order placed successfully.');
});

export const listMine = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized('Authentication required.');
  const result = await orderService.listMyOrders(req.user.id, req.query as OrderListQuery);
  sendSuccess(res, result);
});

export const getMine = asyncHandler(async (req: Request<{ id: string }>, res: Response) => {
  if (!req.user) throw ApiError.unauthorized('Authentication required.');
  const order = await orderService.getMyOrder(req.user.id, req.params.id);
  sendSuccess(res, order);
});

export const cancelMine = asyncHandler(async (req: Request<{ id: string }>, res: Response) => {
  if (!req.user) throw ApiError.unauthorized('Authentication required.');
  const { reason } = req.body as CancelOrderInput;
  const order = await orderService.cancelMyOrder(req.user.id, req.params.id, reason);
  sendSuccess(res, order, 'Order cancelled.');
});

export const submitPaymentProof = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    if (!req.user) throw ApiError.unauthorized('Authentication required.');
    if (!req.file) {
      throw ApiError.badRequest(
        'A payment screenshot is required. Send it in the "screenshot" field.',
      );
    }
    const order = await orderService.submitPaymentProof(
      req.user.id,
      req.params.id,
      req.body as SubmitPaymentProofInput,
      req.file,
    );
    sendSuccess(res, order, 'Payment proof submitted. We will verify it shortly.');
  },
);

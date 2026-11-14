import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import * as addressService from '../services/address.service.js';
import type { CreateAddressInput, UpdateAddressInput } from '@dreamora/shared';

/**
 * Thin customer address controller (CLAUDE.md §9). Every route is already
 * behind `authenticate` + `authorizeRoles('customer')`, so `req.user` is a
 * logged-in customer; we still guard it explicitly to keep the types honest
 * (mirrors order.controller.ts). All ops are OWNERSHIP-SCOPED in the service.
 */

export const listMine = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized('Authentication required.');
  const addresses = await addressService.listMyAddresses(req.user.id);
  sendSuccess(res, addresses);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized('Authentication required.');
  const address = await addressService.createAddress(req.user.id, req.body as CreateAddressInput);
  sendCreated(res, address, 'Address saved.');
});

export const update = asyncHandler(async (req: Request<{ id: string }>, res: Response) => {
  if (!req.user) throw ApiError.unauthorized('Authentication required.');
  const address = await addressService.updateAddress(
    req.user.id,
    req.params.id,
    req.body as UpdateAddressInput,
  );
  sendSuccess(res, address, 'Address updated.');
});

export const remove = asyncHandler(async (req: Request<{ id: string }>, res: Response) => {
  if (!req.user) throw ApiError.unauthorized('Authentication required.');
  await addressService.removeAddress(req.user.id, req.params.id);
  sendSuccess(res, null, 'Address deleted.');
});

export const setDefault = asyncHandler(async (req: Request<{ id: string }>, res: Response) => {
  if (!req.user) throw ApiError.unauthorized('Authentication required.');
  const address = await addressService.setDefaultAddress(req.user.id, req.params.id);
  sendSuccess(res, address, 'Default address updated.');
});

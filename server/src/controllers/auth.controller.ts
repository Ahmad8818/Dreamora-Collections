import type { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendCreated } from '../utils/apiResponse.js';
import * as authService from '../services/auth.service.js';
import { REFRESH_COOKIE_NAME } from '../utils/cookies.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Thin controllers — parse request, call the service, shape the response.
 * All real logic lives in auth.service.ts (CLAUDE.md §49).
 */

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerUser(req.body, res);
  sendCreated(res, result, 'Account created successfully.');
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginUser(req.body, res);
  sendSuccess(res, result, 'Logged in successfully.');
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const cookieToken = req.signedCookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  const result = await authService.refreshSession(cookieToken, res);
  sendSuccess(res, result, 'Session refreshed.');
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized('Authentication required.');
  await authService.logoutUser(req.user.id, res);
  sendSuccess(res, null, 'Logged out successfully.');
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized('Authentication required.');
  const user = await authService.getCurrentUser(req.user.id);
  sendSuccess(res, user);
});

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized('Authentication required.');
  const user = await authService.updateProfile(req.user.id, req.body);
  sendSuccess(res, user, 'Profile updated.');
});

import type { Response } from 'express';
import { User, type UserDoc } from '../models/User.model.js';
import { ApiError } from '../utils/ApiError.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { isDisposableEmail } from '../utils/disposableEmail.js';
import { normalizePakistaniPhone } from '@dreamora/shared';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt.js';
import { setRefreshTokenCookie, clearRefreshTokenCookie } from '../utils/cookies.js';
import { sendEmail } from './email.service.js';
import { welcomeEmailTemplate } from '../emails/welcome.email.js';
import { logger } from '../config/logger.js';
import type { RegisterInput, LoginInput, UpdateProfileInput } from '@dreamora/shared';

interface AuthTokens {
  accessToken: string;
}

/** Shape returned to the client — never includes passwordHash. */
function toPublicUser(user: UserDoc) {
  return {
    id: String(user._id),
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
}

async function issueTokensAndSetCookie(res: Response, user: UserDoc): Promise<AuthTokens> {
  const accessToken = signAccessToken({ sub: String(user._id), role: user.role as 'customer' | 'admin' });
  const refreshToken = signRefreshToken({
    sub: String(user._id),
    tokenVersion: user.refreshTokenVersion,
  });
  setRefreshTokenCookie(res, refreshToken);
  return { accessToken };
}

export async function registerUser(input: RegisterInput, res: Response) {
  const email = input.email.trim().toLowerCase();
  const phone = normalizePakistaniPhone(input.phone);

  if (isDisposableEmail(email)) {
    throw ApiError.badRequest('Disposable or temporary email addresses are not allowed.');
  }

  const [existingEmail, existingPhone] = await Promise.all([
    User.findOne({ email }),
    User.findOne({ phone }),
  ]);
  if (existingEmail) throw ApiError.conflict('An account with this email already exists.');
  if (existingPhone) throw ApiError.conflict('An account with this phone number already exists.');

  const passwordHash = await hashPassword(input.password);

  const user = await User.create({
    fullName: input.fullName.trim(),
    email,
    phone,
    passwordHash,
    role: 'customer',
  });

  const tokens = await issueTokensAndSetCookie(res, user);

  // Fire-and-forget — a failed welcome email must never fail registration.
  const { subject, html } = welcomeEmailTemplate(user.fullName);
  void sendEmail({ to: user.email, subject, html }).catch((err) =>
    logger.error({ err }, 'Welcome email failed'),
  );

  return { user: toPublicUser(user), ...tokens };
}

export async function loginUser(input: LoginInput, res: Response) {
  const identifier = input.identifier.trim().toLowerCase();
  const isEmail = identifier.includes('@');

  const user = await User.findOne(
    isEmail ? { email: identifier } : { phone: normalizePakistaniPhone(identifier) },
  ).select('+passwordHash');

  if (!user || !user.isActive) {
    throw ApiError.unauthorized('Invalid credentials.');
  }

  const passwordMatches = await comparePassword(input.password, user.passwordHash);
  if (!passwordMatches) {
    throw ApiError.unauthorized('Invalid credentials.');
  }

  const tokens = await issueTokensAndSetCookie(res, user);
  return { user: toPublicUser(user), ...tokens };
}

export async function refreshSession(refreshTokenCookie: string | undefined, res: Response) {
  if (!refreshTokenCookie) {
    throw ApiError.unauthorized('No refresh token provided.');
  }

  let payload;
  try {
    payload = verifyRefreshToken(refreshTokenCookie);
  } catch {
    throw ApiError.unauthorized('Invalid or expired session. Please log in again.');
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive || user.refreshTokenVersion !== payload.tokenVersion) {
    throw ApiError.unauthorized('Invalid or expired session. Please log in again.');
  }

  const tokens = await issueTokensAndSetCookie(res, user);
  return { user: toPublicUser(user), ...tokens };
}

/**
 * Logout invalidates the refresh token by bumping `refreshTokenVersion`.
 * Trade-off (documented in DOCS/AUTHENTICATION.md): with no per-device
 * session store (deliberately no Redis — CLAUDE.md §4), this logs the
 * user out of every device/session at once rather than just the current
 * one. Acceptable for a v1 storefront; noted in FUTURE_UPDATES.md as a
 * candidate for per-session refresh tokens later.
 */
export async function logoutUser(userId: string, res: Response): Promise<void> {
  await User.findByIdAndUpdate(userId, { $inc: { refreshTokenVersion: 1 } });
  clearRefreshTokenCookie(res);
}

export async function getCurrentUser(userId: string) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found.');
  return toPublicUser(user);
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found.');

  if (input.fullName) user.fullName = input.fullName.trim();
  await user.save();

  return toPublicUser(user);
}

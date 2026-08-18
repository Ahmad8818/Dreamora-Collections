import { z } from 'zod';
import { PAKISTANI_PHONE_REGEX } from '../utils/phone.js';

/**
 * Shared auth validation — the SAME schemas are used by the server as the
 * authoritative check (via middleware/validate.ts) and can be reused by
 * admin/client forms (React Hook Form + zodResolver) for UX validation,
 * so the two never drift apart (CLAUDE.md §21).
 *
 * Server-side-only checks that can't live here because they need a
 * database or a Node-only package (disposable-email-domain lookup,
 * email/phone uniqueness) are layered on top in
 * server/src/services/auth.service.ts — this file only encodes *format*
 * rules.
 */
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password is too long')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is too short').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  phone: z
    .string()
    .trim()
    .regex(PAKISTANI_PHONE_REGEX, 'Enter a valid Pakistani mobile number'),
  password: passwordSchema,
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  // Accepts either an email or a Pakistani phone number.
  identifier: z.string().trim().min(3, 'Enter your email or phone number'),
  password: z.string().min(1, 'Password is required'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is too short').max(80).optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

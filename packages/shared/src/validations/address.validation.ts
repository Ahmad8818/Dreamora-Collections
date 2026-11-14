import { z } from 'zod';
import { shippingAddressInputSchema } from './order.validation.js';

/**
 * Saved-address validation (CLAUDE.md §21). Reuses the exact same field shape
 * as the checkout `shippingAddressInputSchema` — including its Pakistani-phone
 * `.refine(...).transform(normalizePakistaniPhone)` (NOT `registerSchema`'s bare
 * regex) — and adds the two fields a *saved* address has that an inline checkout
 * address does not: an optional `label` and an `isDefault` flag. One schema for
 * the storefront form and the server write, so the two never drift.
 */
export const createAddressSchema = shippingAddressInputSchema.extend({
  label: z.string().trim().max(40).optional(),
  isDefault: z.boolean().optional(),
});
export type CreateAddressInput = z.infer<typeof createAddressSchema>;

/**
 * Update reuses the same rules but every field is optional — a PATCH may touch
 * only what changed. The service applies it over the existing document and the
 * server remains authoritative on ownership + default handling.
 */
export const updateAddressSchema = createAddressSchema.partial();
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;

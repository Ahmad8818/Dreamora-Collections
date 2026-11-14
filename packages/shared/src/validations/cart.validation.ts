import { z } from 'zod';
import { objectIdSchema } from './catalog.validation.js';

/**
 * Shared cart validation (CLAUDE.md §13, §21). The cart is stateless — the
 * client owns it (localStorage) for guests and logged-in users alike; the
 * server never stores a cart and never reserves stock (CLAUDE.md §2). These
 * schemas are the authoritative shape for `POST /api/cart/validate`, which
 * re-prices and availability-checks a cart against the database.
 *
 * A cart LINE is only a variant id + quantity — nothing else the client sends
 * (price, name, image) is ever trusted; the server looks all of that up.
 */

export const cartLineSchema = z.object({
  variantId: objectIdSchema,
  quantity: z
    .number({ invalid_type_error: 'Quantity must be a number' })
    .int('Quantity must be a whole number')
    .min(1, 'Quantity must be at least 1')
    .max(99, 'Quantity is too large'),
});
export type CartLineInput = z.infer<typeof cartLineSchema>;

export const validateCartSchema = z.object({
  items: z
    .array(cartLineSchema)
    .min(1, 'Your cart is empty')
    .max(50, 'Too many items in the cart'),
  /** Optional delivery city so the response can include a live shipping quote. */
  city: z.string().trim().min(1).max(80).optional(),
});
export type ValidateCartInput = z.infer<typeof validateCartSchema>;

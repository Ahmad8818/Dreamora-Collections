import { z } from 'zod';
import { objectIdSchema } from './catalog.validation.js';
import { cartLineSchema } from './cart.validation.js';
import { isValidPakistaniPhone, normalizePakistaniPhone } from '../utils/phone.js';

/**
 * Shared order/checkout validation (CLAUDE.md §16, §21). Order creation carries
 * an INLINE shipping address (saved-address CRUD is Phase 9); the server
 * validates it here and snapshots it onto the Order. Line items reuse the same
 * `cartLineSchema` as the cart — a checkout is a cart plus an address and a
 * chosen payment method.
 *
 * Format/shape only: stock, price, the shipping charge and the order total are
 * all recomputed server-side and never trusted from the client (CLAUDE.md §9).
 */

/**
 * Inline shipping address. Mirrors the Order's `shippingAddress` snapshot
 * fields exactly (no user / label / isDefault — those belong to the Phase 9
 * saved Address). The phone is validated as a Pakistani mobile and normalized
 * to the canonical `+92…` form so the stored snapshot is always consistent.
 */
export const shippingAddressInputSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is too short').max(120),
  phone: z
    .string()
    .trim()
    .refine(isValidPakistaniPhone, 'Enter a valid Pakistani mobile number')
    .transform(normalizePakistaniPhone),
  houseNo: z.string().trim().min(1, 'House / flat no. is required').max(120),
  street: z.string().trim().min(1, 'Street / area is required').max(200),
  city: z.string().trim().min(1, 'City is required').max(80),
  province: z.string().trim().min(1, 'Province is required').max(80),
  postalCode: z.string().trim().max(20).optional(),
});
export type ShippingAddressInput = z.infer<typeof shippingAddressInputSchema>;

export const createOrderSchema = z.object({
  items: z
    .array(cartLineSchema)
    .min(1, 'Your cart is empty')
    .max(50, 'Too many items in the cart'),
  shippingAddress: shippingAddressInputSchema,
  /** The chosen payment method's id; the server maps it to a type + status. */
  paymentMethodId: objectIdSchema,
  orderNotes: z.string().trim().max(1000).optional(),
});
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

/** Customer "my orders" listing — pagination only. */
export const orderListQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
});
export type OrderListQuery = z.infer<typeof orderListQuerySchema>;

export const cancelOrderSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});
export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;

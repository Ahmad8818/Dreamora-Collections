import { z } from 'zod';
import { PAYMENT_METHOD_TYPE, MANUAL_PAYMENT_METHOD_TYPES } from '../constants/order.js';
import { imageUrlSchema, objectIdSchema } from './catalog.validation.js';

/**
 * Shared payment-method configuration validation (CLAUDE.md §15, §21).
 * Methods are admin-configured: COD needs no account details; the three
 * manual methods (Bank Transfer / Easypaisa / JazzCash) carry the account
 * info the customer needs to pay. `type` is set on create and never changed
 * afterward (it defines the method's verification semantics), so it is absent
 * from the update schema.
 *
 * Server-only rules (one config per type) live in the payment service; this
 * file encodes format/shape and the "a manual method must be payable" rule.
 */

const labelSchema = z.string().trim().min(2, 'Label is too short').max(60);
const detailSchema = z.string().trim().max(120);

/** A manual method with no way to actually pay it is useless to a customer. */
function manualMethodIsPayable(data: {
  type?: string | null;
  accountNumber?: string | null;
  iban?: string | null;
  qrImage?: string | null;
  instructions?: string | null;
}): boolean {
  if (!data.type || !MANUAL_PAYMENT_METHOD_TYPES.includes(data.type as never)) return true;
  return Boolean(
    data.accountNumber?.trim() ||
      data.iban?.trim() ||
      data.qrImage?.trim() ||
      data.instructions?.trim(),
  );
}

const PAYABLE_MESSAGE =
  'A manual method needs at least one of: account number, IBAN, QR image, or instructions.';

export const createPaymentMethodSchema = z
  .object({
    type: z.nativeEnum(PAYMENT_METHOD_TYPE),
    label: labelSchema,
    accountTitle: detailSchema.optional(),
    accountNumber: detailSchema.optional(),
    iban: detailSchema.optional(),
    qrImage: imageUrlSchema.optional(),
    instructions: z.string().trim().max(1000).optional(),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().optional(),
  })
  .refine(manualMethodIsPayable, { message: PAYABLE_MESSAGE, path: ['accountNumber'] });
export type CreatePaymentMethodInput = z.infer<typeof createPaymentMethodSchema>;

/**
 * Update never changes `type`. The manual-payable rule can't be fully checked
 * here (a PATCH may omit `type` and the details it doesn't touch), so the
 * service re-validates the merged document against the same rule.
 */
export const updatePaymentMethodSchema = z.object({
  label: labelSchema.optional(),
  accountTitle: detailSchema.optional(),
  accountNumber: detailSchema.optional(),
  iban: detailSchema.optional(),
  qrImage: imageUrlSchema.optional(),
  instructions: z.string().trim().max(1000).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});
export type UpdatePaymentMethodInput = z.infer<typeof updatePaymentMethodSchema>;

export const reorderPaymentMethodsSchema = z.object({
  items: z
    .array(z.object({ id: objectIdSchema, sortOrder: z.number().int() }))
    .min(1, 'Provide at least one payment method to reorder'),
});
export type ReorderPaymentMethodsInput = z.infer<typeof reorderPaymentMethodsSchema>;

// Shared with the service so the merged-update check reuses one definition.
export { manualMethodIsPayable, PAYABLE_MESSAGE };

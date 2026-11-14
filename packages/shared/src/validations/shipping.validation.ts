import { z } from 'zod';

/**
 * Shared shipping validation (CLAUDE.md §14, §21). One store-wide default
 * charge plus optional per-city overrides; resolution order is
 * city-rule-if-active-else-default, applied by the server's shipping service
 * which is the SOLE authority on the amount used in order totals. These
 * schemas encode format/shape only — city uniqueness is enforced in the
 * service against the database.
 *
 * City is trimmed + lowercased here so lookups are case-insensitive without a
 * collation config and match the ShippingRule model's stored form.
 */

const citySchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, 'City name is too short')
  .max(80, 'City name is too long');

const chargeSchema = z
  .number({ invalid_type_error: 'Charge must be a number' })
  .min(0, 'Charge cannot be negative')
  .max(1_000_000, 'Charge is unrealistically high');

// ── Store default (singleton) ─────────────────────────────────────────────

export const updateShippingSettingsSchema = z.object({
  defaultCharge: chargeSchema,
});
export type UpdateShippingSettingsInput = z.infer<typeof updateShippingSettingsSchema>;

// ── Per-city rules ──────────────────────────────────────────────────────────

export const createShippingRuleSchema = z.object({
  city: citySchema,
  charge: chargeSchema,
  isActive: z.boolean().optional(),
});
export type CreateShippingRuleInput = z.infer<typeof createShippingRuleSchema>;

/** PATCH updates only what it sends. */
export const updateShippingRuleSchema = createShippingRuleSchema.partial();
export type UpdateShippingRuleInput = z.infer<typeof updateShippingRuleSchema>;

// ── Public quote query ──────────────────────────────────────────────────────

/**
 * Public shipping quote. `city` is optional — with no city (or an unknown
 * one) the server returns the default charge, so the storefront can show a
 * shipping figure before the customer has chosen a city.
 */
export const shippingQuoteQuerySchema = z.object({
  city: citySchema.optional(),
});
export type ShippingQuoteQuery = z.infer<typeof shippingQuoteQuerySchema>;

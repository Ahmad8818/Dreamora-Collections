import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { toJSONPlugin, baseSchemaOptions } from '../utils/mongooseHelpers.js';

/**
 * City-specific shipping charge (CLAUDE.md §28). Resolution order applied
 * by the shipping service (Phase 6): if an active rule exists for the
 * customer's city, use it; otherwise fall back to ShippingSettings'
 * defaultCharge. City is stored lowercase/trimmed so lookups are
 * case-insensitive without a collation config.
 */
const shippingRuleSchema = new Schema(
  {
    city: { type: String, required: true, trim: true, lowercase: true },
    charge: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  baseSchemaOptions,
);

shippingRuleSchema.index({ city: 1 }, { unique: true });

shippingRuleSchema.plugin(toJSONPlugin);

export type ShippingRuleDoc = HydratedDocument<InferSchemaType<typeof shippingRuleSchema>>;
export const ShippingRule = model('ShippingRule', shippingRuleSchema);

import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { toJSONPlugin, baseSchemaOptions } from '../utils/mongooseHelpers.js';

/**
 * Admin-managed promotional deals (CLAUDE.md §44). Never hardcoded on the
 * frontend. A deal targets either specific products or whole categories,
 * not both at once — enforced by the service layer in Phase 4/12, not
 * here at the schema level (schema stays permissive; business rule lives
 * in services per CLAUDE.md §49 "controllers stay thin, services hold
 * business logic").
 */
const dealSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },

    discountType: { type: String, enum: ['PERCENTAGE', 'FIXED'], required: true },
    discountValue: { type: Number, required: true, min: 0 },

    products: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
    categories: [{ type: Schema.Types.ObjectId, ref: 'Category' }],

    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
  },
  baseSchemaOptions,
);

dealSchema.index({ isActive: 1, startDate: 1, endDate: 1 });

dealSchema.plugin(toJSONPlugin);

export type DealDoc = HydratedDocument<InferSchemaType<typeof dealSchema>>;
export const Deal = model('Deal', dealSchema);

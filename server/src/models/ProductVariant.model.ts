import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { toJSONPlugin, baseSchemaOptions } from '../utils/mongooseHelpers.js';

/**
 * A ProductVariant is the actual sellable unit — a specific combination of
 * attribute values (e.g. Size: King, Color: Navy Blue) with its own SKU,
 * price, stock, and weight. Kept as its own collection rather than
 * embedded in Product because:
 *  - stock updates happen at high frequency (every order) and must be
 *    atomic; embedding would force a rewrite of the whole Product doc
 *    (and all its sibling variants) for a single stock decrement
 *  - variants need independent unique SKUs and independent indexing for
 *    fast lookup at checkout time
 * See CLAUDE.md §7/§12 and DOCS/VARIANT_SYSTEM.md.
 *
 * `attributes` is a flexible array of {group, value} pairs rather than
 * fixed Size/Color fields, so a product can define any variant groups it
 * needs (Material, Design, ...) without a schema change.
 */
const productVariantSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true },

    attributes: {
      type: [
        {
          group: { type: String, required: true, trim: true }, // e.g. "Size"
          value: { type: String, required: true, trim: true }, // e.g. "King"
        },
      ],
      required: true,
      validate: {
        validator: (v: unknown[]) => Array.isArray(v) && v.length > 0,
        message: 'A variant must have at least one attribute (e.g. Size).',
      },
    },

    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0, default: null },

    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 5 },

    weightKg: { type: Number, required: true, min: 0 },

    images: { type: [String], default: [] }, // optional variant-specific images
    isActive: { type: Boolean, default: true },
  },
  baseSchemaOptions,
);

// `sku` uniqueness is declared inline via `unique: true` above; only the
// secondary lookup indexes need explicit declarations here.
productVariantSchema.index({ product: 1, isActive: 1 });
productVariantSchema.index({ stock: 1 });

productVariantSchema.plugin(toJSONPlugin);

export type ProductVariantDoc = HydratedDocument<
  InferSchemaType<typeof productVariantSchema>
>;
export const ProductVariant = model('ProductVariant', productVariantSchema);

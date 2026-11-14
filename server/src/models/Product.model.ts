import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { toJSONPlugin, baseSchemaOptions } from '../utils/mongooseHelpers.js';

/**
 * Product-level information. Actual sellable price/stock/SKU live on
 * ProductVariant (see ProductVariant.model.ts and DOCS/VARIANT_SYSTEM.md)
 * — a Product is never sold directly, only through its variants.
 *
 * `variantGroups` defines which attribute groups this product uses (e.g.
 * Size, Color) and the allowed values for each — admin-defined per
 * product, never hardcoded (CLAUDE.md §11). ProductVariant documents
 * reference these group names in their own `attributes` array; the
 * service layer (Phase 4) validates that a variant's attributes match one
 * of this product's declared groups/values.
 *
 * `startingPrice` is a denormalized cache of the lowest active variant
 * price, updated whenever a variant is created/updated/deactivated. It
 * exists purely so shop/category listing pages can display a price
 * without joining every variant for every product in a list — the
 * variant documents remain the source of truth.
 */
const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },

    shortDescription: { type: String, trim: true },
    description: { type: String, trim: true },
    fabric: { type: String, trim: true },
    whatsIncluded: { type: [String], default: [] },
    careInstructions: { type: String, trim: true },

    images: { type: [String], default: [] }, // Cloudinary secure_urls
    tags: { type: [String], default: [] },

    variantGroups: {
      type: [
        {
          name: { type: String, required: true, trim: true }, // e.g. "Size"
          values: { type: [String], required: true }, // e.g. ["Single","Queen","King"]
        },
      ],
      default: [],
    },

    startingPrice: { type: Number, default: null },

    isActive: { type: Boolean, default: true },

    seo: {
      title: { type: String, trim: true },
      description: { type: String, trim: true },
      ogImage: { type: String, trim: true },
    },
  },
  baseSchemaOptions,
);

// `slug` uniqueness is declared inline via `unique: true` above; only the
// secondary/text indexes need explicit declarations here.
productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ name: 'text', description: 'text', tags: 'text' });

productSchema.plugin(toJSONPlugin);

export type ProductDoc = HydratedDocument<InferSchemaType<typeof productSchema>>;
/** Plain (lean) shape of a Product — what `.find().lean()` / pagination returns. */
export type ProductAttrs = InferSchemaType<typeof productSchema>;
export const Product = model('Product', productSchema);

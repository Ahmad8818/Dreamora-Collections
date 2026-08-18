import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { toJSONPlugin, baseSchemaOptions } from '../utils/mongooseHelpers.js';

/**
 * Fully admin-managed — categories are never hardcoded in the frontend
 * (CLAUDE.md §9). Admin can add new categories at any time without a code
 * change.
 */
const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true },
    image: { type: String, trim: true }, // Cloudinary secure_url
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    seo: {
      title: { type: String, trim: true },
      description: { type: String, trim: true },
    },
  },
  baseSchemaOptions,
);

// `slug` uniqueness is declared inline via `unique: true` above; only the
// secondary compound index needs an explicit declaration here.
categorySchema.index({ isActive: 1, sortOrder: 1 });

categorySchema.plugin(toJSONPlugin);

export type CategoryDoc = HydratedDocument<InferSchemaType<typeof categorySchema>>;
export const Category = model('Category', categorySchema);

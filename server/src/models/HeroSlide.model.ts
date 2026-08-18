import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { toJSONPlugin, baseSchemaOptions } from '../utils/mongooseHelpers.js';

/**
 * Admin-managed homepage hero slider (CLAUDE.md §15). Separate desktop
 * and mobile images are required since the hero is a full-bleed visual
 * that needs different crops per breakpoint.
 */
const heroSlideSchema = new Schema(
  {
    desktopImage: { type: String, required: true }, // Cloudinary secure_url
    mobileImage: { type: String, required: true },
    heading: { type: String, trim: true },
    subheading: { type: String, trim: true },
    ctaText: { type: String, trim: true },
    ctaUrl: { type: String, trim: true },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  baseSchemaOptions,
);

heroSlideSchema.index({ isActive: 1, sortOrder: 1 });

heroSlideSchema.plugin(toJSONPlugin);

export type HeroSlideDoc = HydratedDocument<InferSchemaType<typeof heroSlideSchema>>;
export const HeroSlide = model('HeroSlide', heroSlideSchema);

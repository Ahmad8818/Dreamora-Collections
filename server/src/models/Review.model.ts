import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { toJSONPlugin, baseSchemaOptions } from '../utils/mongooseHelpers.js';

/**
 * Only customers with a qualifying verified purchase may review a product
 * (CLAUDE.md §38). `order` links the review back to the specific
 * purchase that made it eligible, and `isVerifiedPurchase` is stored
 * (not derived at read time) so the "Verified Purchase" badge is stable
 * even if the order is later modified.
 */
const reviewSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    order: { type: Schema.Types.ObjectId, ref: 'Order', required: true },

    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, trim: true },
    images: { type: [String], default: [] }, // Cloudinary secure_urls

    isVerifiedPurchase: { type: Boolean, default: true },
  },
  baseSchemaOptions,
);

reviewSchema.index({ product: 1, createdAt: -1 });
// One review per user per product per order — prevents duplicate reviews
// for the same qualifying purchase.
reviewSchema.index({ user: 1, product: 1, order: 1 }, { unique: true });

reviewSchema.plugin(toJSONPlugin);

export type ReviewDoc = HydratedDocument<InferSchemaType<typeof reviewSchema>>;
export const Review = model('Review', reviewSchema);

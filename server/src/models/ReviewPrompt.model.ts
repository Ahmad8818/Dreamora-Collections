import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { toJSONPlugin, baseSchemaOptions } from '../utils/mongooseHelpers.js';

/**
 * Server-persisted state for the post-purchase review prompt
 * (CLAUDE.md §39). When a customer taps "Don't Ask Me Again" for a given
 * product/purchase, a document is written here so that specific prompt
 * never resurfaces — without this, the prompt would have nowhere durable
 * to remember the dismissal and would nag the customer on every visit.
 */
const reviewPromptSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    order: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
    status: {
      type: String,
      enum: ['PENDING', 'DISMISSED', 'REVIEWED'],
      default: 'PENDING',
    },
  },
  baseSchemaOptions,
);

reviewPromptSchema.index({ user: 1, product: 1, order: 1 }, { unique: true });

reviewPromptSchema.plugin(toJSONPlugin);

export type ReviewPromptDoc = HydratedDocument<InferSchemaType<typeof reviewPromptSchema>>;
export const ReviewPrompt = model('ReviewPrompt', reviewPromptSchema);

import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { toJSONPlugin, baseSchemaOptions } from '../utils/mongooseHelpers.js';

/**
 * Admin-managed top announcement bar (CLAUDE.md §16), e.g. "Free Delivery
 * Across Pakistan". Modeled as a normal collection (not a hardcoded
 * singleton) — the service layer in Phase 12 is responsible for treating
 * "isActive" as effectively one-at-a-time if that's the desired UX.
 */
const announcementBarSchema = new Schema(
  {
    message: { type: String, required: true, trim: true },
    link: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
  },
  baseSchemaOptions,
);

announcementBarSchema.index({ isActive: 1 });

announcementBarSchema.plugin(toJSONPlugin);

export type AnnouncementBarDoc = HydratedDocument<
  InferSchemaType<typeof announcementBarSchema>
>;
export const AnnouncementBar = model('AnnouncementBar', announcementBarSchema);

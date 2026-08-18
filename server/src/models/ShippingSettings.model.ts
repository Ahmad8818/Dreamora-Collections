import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { toJSONPlugin, baseSchemaOptions } from '../utils/mongooseHelpers.js';

/**
 * Singleton document holding the store-wide default shipping charge used
 * when no city-specific ShippingRule matches (CLAUDE.md §28). Modeled as
 * its own tiny collection (rather than a field bolted onto some other
 * model) so the shipping service has one obvious place to
 * upsert/read it. The service layer enforces there is only ever one
 * document via findOneAndUpdate(..., { upsert: true }) — not a hardcoded
 * fixed _id, to keep this a normal Mongoose collection.
 */
const shippingSettingsSchema = new Schema(
  {
    defaultCharge: { type: Number, required: true, min: 0, default: 200 },
  },
  baseSchemaOptions,
);

shippingSettingsSchema.plugin(toJSONPlugin);

export type ShippingSettingsDoc = HydratedDocument<
  InferSchemaType<typeof shippingSettingsSchema>
>;
export const ShippingSettings = model('ShippingSettings', shippingSettingsSchema);

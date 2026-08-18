import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { toJSONPlugin, baseSchemaOptions } from '../utils/mongooseHelpers.js';

/**
 * A customer's saved, reusable address (CLAUDE.md §27). One-off checkout
 * addresses the customer chooses NOT to save are never written here — they
 * live only as the snapshot embedded on the Order (see Order.model.ts).
 */
const addressSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    label: { type: String, trim: true }, // e.g. "Home", "Office"
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    houseNo: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    province: { type: String, required: true, trim: true },
    postalCode: { type: String, trim: true },
    isDefault: { type: Boolean, default: false },
  },
  baseSchemaOptions,
);

addressSchema.index({ user: 1 });

addressSchema.plugin(toJSONPlugin);

export type AddressDoc = HydratedDocument<InferSchemaType<typeof addressSchema>>;
export const Address = model('Address', addressSchema);

import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { toJSONPlugin, baseSchemaOptions } from '../utils/mongooseHelpers.js';
import { PAYMENT_METHOD_TYPE } from '@dreamora/shared';

/**
 * Admin-configured payment methods (COD, Bank Transfer, Easypaisa,
 * JazzCash). COD needs no account details; the other three carry account
 * info the customer sees at checkout (CLAUDE.md §30).
 */
const paymentMethodSchema = new Schema(
  {
    type: { type: String, enum: Object.values(PAYMENT_METHOD_TYPE), required: true },
    label: { type: String, required: true, trim: true },
    accountTitle: { type: String, trim: true },
    accountNumber: { type: String, trim: true },
    iban: { type: String, trim: true },
    qrImage: { type: String, trim: true }, // Cloudinary secure_url
    instructions: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  baseSchemaOptions,
);

paymentMethodSchema.index({ isActive: 1, sortOrder: 1 });

paymentMethodSchema.plugin(toJSONPlugin);

export type PaymentMethodDoc = HydratedDocument<
  InferSchemaType<typeof paymentMethodSchema>
>;
export const PaymentMethod = model('PaymentMethod', paymentMethodSchema);

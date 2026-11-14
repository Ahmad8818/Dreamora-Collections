import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { PAYMENT_VERIFICATION_STATUS } from '@dreamora/shared';
import { toJSONPlugin, baseSchemaOptions } from '../utils/mongooseHelpers.js';

/**
 * Customer-submitted proof of manual payment (Bank Transfer / Easypaisa /
 * JazzCash) — transaction ID AND screenshot are both required
 * (CLAUDE.md §32). Admin manually verifies or rejects; there is no
 * automatic payment verification anywhere in this system.
 */
const paymentVerificationSchema = new Schema(
  {
    order: { type: Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
    paymentMethodType: { type: String, required: true },
    transactionId: { type: String, required: true, trim: true },
    amountPaid: { type: Number, required: true, min: 0 },
    screenshotUrl: { type: String, required: true }, // Cloudinary secure_url

    status: {
      type: String,
      enum: Object.values(PAYMENT_VERIFICATION_STATUS),
      default: PAYMENT_VERIFICATION_STATUS.PENDING,
    },
    verifiedAt: { type: Date },
    adminNote: { type: String, trim: true },
  },
  baseSchemaOptions,
);

// `order` uniqueness (one verification per order) is declared inline via
// `unique: true` above; only the status lookup index is explicit here.
paymentVerificationSchema.index({ status: 1 });

paymentVerificationSchema.plugin(toJSONPlugin);

export type PaymentVerificationDoc = HydratedDocument<
  InferSchemaType<typeof paymentVerificationSchema>
>;
export const PaymentVerification = model('PaymentVerification', paymentVerificationSchema);

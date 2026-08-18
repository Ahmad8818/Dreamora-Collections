import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import { toJSONPlugin, baseSchemaOptions } from '../utils/mongooseHelpers.js';
import {
  ORDER_STATUS,
  PAYMENT_STATUS,
  PAYMENT_METHOD_TYPE,
} from '@dreamora/shared';

/**
 * Order status and payment status are two independent fields — they
 * change on different timelines owned by different actors (courier
 * progress vs. finance verification). Never combine them (CLAUDE.md §16,
 * DOCS/ORDERS.md).
 *
 * `items[]` stores a full SNAPSHOT of each line at the moment of purchase
 * (name, image, attributes, sku, unit price, weight) rather than only a
 * reference to the live Product/ProductVariant. This is deliberate: if
 * the admin later renames a product or changes its price, historical
 * orders must still display exactly what the customer actually bought
 * and paid for (CLAUDE.md §42).
 *
 * `shippingAddress` is likewise a snapshot, not a reference to the
 * customer's saved Address — an edited or deleted saved address must
 * never change the delivery details of a past order.
 */
const orderItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    variant: { type: Schema.Types.ObjectId, ref: 'ProductVariant', required: true },
    productName: { type: String, required: true },
    productImage: { type: String },
    sku: { type: String, required: true },
    attributes: [{ group: String, value: String }],
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    weightKg: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const shippingAddressSnapshotSchema = new Schema(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    houseNo: { type: String, required: true },
    street: { type: String, required: true },
    city: { type: String, required: true },
    province: { type: String, required: true },
    postalCode: { type: String },
  },
  { _id: false },
);

const statusHistoryEntrySchema = new Schema(
  {
    status: { type: String, required: true },
    changedAt: { type: Date, default: Date.now },
    note: { type: String },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },

    items: { type: [orderItemSchema], required: true },

    subtotal: { type: Number, required: true, min: 0 },
    shippingCharge: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },

    shippingAddress: { type: shippingAddressSnapshotSchema, required: true },

    orderStatus: {
      type: String,
      enum: Object.values(ORDER_STATUS),
      default: ORDER_STATUS.NEW,
    },
    paymentStatus: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.PENDING,
    },
    paymentMethodType: {
      type: String,
      enum: Object.values(PAYMENT_METHOD_TYPE),
      required: true,
    },
    paymentVerification: { type: Schema.Types.ObjectId, ref: 'PaymentVerification' },

    statusHistory: { type: [statusHistoryEntrySchema], default: [] },

    orderNotes: { type: String, trim: true },
    cancelledAt: { type: Date },
    cancelReason: { type: String, trim: true },
  },
  baseSchemaOptions,
);

// `orderNumber` uniqueness is declared inline via `unique: true` above;
// only the secondary lookup indexes need explicit declarations here.
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1 });
orderSchema.index({ paymentStatus: 1 });

orderSchema.plugin(toJSONPlugin);

export type OrderDoc = HydratedDocument<InferSchemaType<typeof orderSchema>>;
export const Order = model('Order', orderSchema);

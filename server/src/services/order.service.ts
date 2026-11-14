import mongoose, { Types } from 'mongoose';
import {
  computeLineTotal,
  computeSubtotal,
  computeOrderTotal,
  paymentRequiresVerification,
  ORDER_STATUS,
  PAYMENT_STATUS,
  PAYMENT_METHOD_TYPE,
  PAYMENT_VERIFICATION_STATUS,
  NON_CANCELLABLE_ORDER_STATUSES,
} from '@dreamora/shared';
import type {
  CreateOrderInput,
  OrderListQuery,
  PaymentMethodType,
  SubmitPaymentProofInput,
  Order as OrderView,
} from '@dreamora/shared';
import { Order } from '../models/Order.model.js';
import type { OrderDoc } from '../models/Order.model.js';
import { ProductVariant } from '../models/ProductVariant.model.js';
import { Product } from '../models/Product.model.js';
import { PaymentVerification } from '../models/PaymentVerification.model.js';
import { ApiError } from '../utils/ApiError.js';
import { paginate } from '../utils/paginate.js';
import { resolveShippingCharge } from './shipping.service.js';
import { getPaymentMethodById } from './paymentMethod.service.js';
import { uploadImage } from './upload.service.js';

/**
 * Checkout / order business logic (CLAUDE.md §13, §16, DOCS/INVENTORY.md §3,
 * DOCS/ORDERS.md). The server is the SOLE authority on every price, stock
 * level, shipping charge, and total — the client-submitted amounts are never
 * trusted (CLAUDE.md §9). Order creation:
 *
 *   1. resolves + validates the chosen payment method,
 *   2. merges duplicate lines and re-validates every line against the live
 *      catalog (existence → active → sufficient stock) with NOTHING decremented,
 *   3. re-prices every line from the variant's current price and snapshots it,
 *   4. computes subtotal / shipping / total from those server-side numbers,
 *   5. decrements stock and writes the Order inside ONE transaction, using a
 *      guarded conditional `$inc` so a concurrent order can never oversell.
 *
 * Stock is only ever touched inside a transaction (decrement on create,
 * re-increment on customer cancel) so an aborted checkout leaves inventory
 * exactly as it was.
 */

/** Snapshot shape for a purchased line (mirrors Order.items[] — a full copy, never a live ref). */
interface OrderItemSnapshot {
  product: Types.ObjectId;
  variant: Types.ObjectId;
  productName: string;
  productImage?: string;
  sku: string;
  attributes: Array<{ group: string; value: string }>;
  unitPrice: number;
  quantity: number;
  weightKg: number;
  lineTotal: number;
}

/** Random 5-char uppercase base36 suffix for a human-friendly order number. */
function randomOrderSuffix(): string {
  let suffix = '';
  for (let i = 0; i < 5; i += 1) {
    suffix += Math.floor(Math.random() * 36).toString(36);
  }
  return suffix.toUpperCase();
}

/**
 * `DRM-YYMMDD-XXXXX`. Re-rolls on the (vanishingly rare) collision; the
 * `unique` index on `orderNumber` is the ultimate backstop. Server runtime
 * `Date` is fine here (this is not a workflow script).
 */
async function generateOrderNumber(): Promise<string> {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const datePart = `${yy}${mm}${dd}`;

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = `DRM-${datePart}-${randomOrderSuffix()}`;
    if (!(await Order.exists({ orderNumber: candidate }))) return candidate;
  }
  throw ApiError.internal('Could not generate a unique order number. Please try again.');
}

/**
 * Merge duplicate variant lines (sum quantities) so a variant appearing twice
 * becomes a single decrement. A `Map` preserves first-insertion order.
 */
function mergeLines(items: CreateOrderInput['items']): Map<string, number> {
  const merged = new Map<string, number>();
  for (const { variantId, quantity } of items) {
    merged.set(variantId, (merged.get(variantId) ?? 0) + quantity);
  }
  return merged;
}

export async function createOrder(userId: string, input: CreateOrderInput): Promise<OrderView> {
  // 1. Resolve + validate the payment method BEFORE any stock work.
  const method = await getPaymentMethodById(input.paymentMethodId); // 404 if missing
  if (!method.isActive) {
    throw ApiError.badRequest('The selected payment method is not available.');
  }
  const paymentMethodType = method.type as PaymentMethodType;

  // 2. Merge lines and load the referenced variants + their products.
  const merged = mergeLines(input.items);
  const variantIds = [...merged.keys()];
  const variants = await ProductVariant.find({ _id: { $in: variantIds } }).lean();
  const variantMap = new Map(variants.map((v) => [String(v._id), v]));
  const productIds = [...new Set(variants.map((v) => String(v.product)))];
  const products = await Product.find({ _id: { $in: productIds } })
    .select('name images isActive')
    .lean();
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  // 3. Validate every line and build snapshots — nothing is decremented yet.
  //    Availability problems (missing / inactive) are a 400; a pure
  //    insufficient-stock problem is a 409 ("stock changed under you").
  const availabilityErrors: Array<{ field?: string; message: string }> = [];
  const stockErrors: Array<{ field?: string; message: string }> = [];
  const items: OrderItemSnapshot[] = [];

  for (const [variantId, quantity] of merged) {
    const variant = variantMap.get(variantId);
    if (!variant) {
      availabilityErrors.push({ field: 'items', message: 'An item in your cart no longer exists.' });
      continue;
    }
    const product = productMap.get(String(variant.product));
    if (!variant.isActive || !product || !product.isActive) {
      availabilityErrors.push({
        field: 'items',
        message: `"${product?.name ?? 'An item'}" is no longer available.`,
      });
      continue;
    }
    if (variant.stock < quantity) {
      stockErrors.push({
        field: 'items',
        message: `Only ${variant.stock} left of "${product.name}".`,
      });
      continue;
    }

    const unitPrice = variant.price; // server truth — the client price is display-only
    items.push({
      product: variant.product,
      variant: variant._id,
      productName: product.name,
      productImage: variant.images?.[0] ?? product.images?.[0],
      sku: variant.sku,
      attributes: variant.attributes.map((a) => ({ group: a.group, value: a.value })),
      unitPrice,
      quantity,
      weightKg: variant.weightKg,
      lineTotal: computeLineTotal(unitPrice, quantity),
    });
  }

  if (availabilityErrors.length > 0) {
    throw ApiError.badRequest(
      'Some items in your cart are no longer available. Please review your cart.',
      [...availabilityErrors, ...stockErrors],
    );
  }
  if (stockErrors.length > 0) {
    throw new ApiError(
      409,
      'Some items in your cart just went out of stock. Please review your cart.',
      stockErrors,
    );
  }

  // 4. Compute totals from the server-side numbers only.
  const subtotal = computeSubtotal(items.map((item) => item.lineTotal));
  const shipping = await resolveShippingCharge(input.shippingAddress.city);
  const shippingCharge = shipping.charge;
  const discountAmount = 0; // no discount engine in v1 (deals are Phase 12)
  const total = computeOrderTotal({ subtotal, shippingCharge, discountAmount });

  // 5. COD is payable immediately; the manual methods await verification.
  const paymentStatus = paymentRequiresVerification(paymentMethodType)
    ? PAYMENT_STATUS.VERIFICATION_PENDING
    : PAYMENT_STATUS.PENDING;

  const orderNumber = await generateOrderNumber();

  // 6. Decrement stock + write the Order atomically. The guarded conditional
  //    update (`stock: { $gte: qty }`) is what makes concurrent oversell
  //    impossible: a loser sees modifiedCount 0 → throw → the whole
  //    transaction rolls back, so nothing is half-decremented.
  const session = await mongoose.startSession();
  try {
    let created: OrderDoc | null = null;
    await session.withTransaction(async () => {
      for (const item of items) {
        const res = await ProductVariant.updateOne(
          { _id: item.variant, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { session },
        );
        if (res.modifiedCount !== 1) {
          throw new ApiError(
            409,
            `"${item.productName}" just went out of stock. Please review your cart.`,
          );
        }
      }

      const docs = await Order.create(
        [
          {
            orderNumber,
            user: userId,
            items,
            subtotal,
            shippingCharge,
            discountAmount,
            total,
            shippingAddress: input.shippingAddress,
            paymentMethodType,
            paymentStatus,
            orderStatus: ORDER_STATUS.NEW,
            orderNotes: input.orderNotes,
            statusHistory: [
              { status: ORDER_STATUS.NEW, changedAt: new Date(), note: 'Order placed' },
            ],
          },
        ],
        { session },
      );
      created = docs[0] ?? null;
    });

    if (!created) throw ApiError.internal('Order could not be created.');
    return (created as OrderDoc).toJSON() as unknown as OrderView;
  } finally {
    await session.endSession();
  }
}

export async function listMyOrders(userId: string, query: OrderListQuery) {
  return paginate(Order, { user: userId }, { page: query.page, pageSize: query.pageSize });
}

export async function getMyOrder(userId: string, id: string): Promise<OrderView> {
  // Populate the manual-payment proof (if any) so the order-detail page can
  // show its status; serialize() at the sendSuccess choke point turns the
  // populated ref into a clean `{ id, ... }`.
  const order = await Order.findOne({ _id: id, user: userId })
    .populate('paymentVerification')
    .lean();
  if (!order) throw ApiError.notFound('Order not found.');
  return order as unknown as OrderView;
}

/**
 * Customer submits proof of a manual payment (Bank Transfer / Easypaisa /
 * JazzCash): a transaction/reference id, the amount paid, and a screenshot
 * (CLAUDE.md §15). COD carries no proof. The order must be owned, manual, and
 * still awaiting verification — a customer may RE-submit while a prior proof
 * was REJECTED (the record is upserted, so there is always exactly one proof
 * per order and any stale admin decision is cleared). The payment status stays
 * `VERIFICATION_PENDING`; the admin verify/reject flow is Phase 10. This never
 * touches order status or stock.
 */
export async function submitPaymentProof(
  userId: string,
  orderId: string,
  input: SubmitPaymentProofInput,
  file: Express.Multer.File,
): Promise<OrderView> {
  const order = await Order.findOne({ _id: orderId, user: userId });
  if (!order) throw ApiError.notFound('Order not found.');

  if (order.paymentMethodType === PAYMENT_METHOD_TYPE.COD) {
    throw ApiError.badRequest('This is a Cash on Delivery order — no payment proof is needed.');
  }
  if (order.paymentStatus !== PAYMENT_STATUS.VERIFICATION_PENDING) {
    throw ApiError.conflict('This order is not awaiting payment verification.');
  }

  // Upload the screenshot to Cloudinary (folder allowlist enforces 'payment');
  // only the secure_url is persisted.
  const uploaded = await uploadImage(file, 'payment');

  // Upsert the proof — unique per order. A resubmission after REJECTED
  // overwrites the record and clears the prior admin decision.
  const verification = await PaymentVerification.findOneAndUpdate(
    { order: order._id },
    {
      $set: {
        order: order._id,
        paymentMethodType: order.paymentMethodType,
        transactionId: input.transactionId,
        amountPaid: input.amountPaid,
        screenshotUrl: uploaded.url,
        status: PAYMENT_VERIFICATION_STATUS.PENDING,
      },
      $unset: { verifiedAt: '', adminNote: '' },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  if (!verification) throw ApiError.internal('Could not record the payment proof.');

  order.paymentVerification = verification._id as Types.ObjectId;
  await order.save();

  const populated = await Order.findById(order._id).populate('paymentVerification').lean();
  return populated as unknown as OrderView;
}

/**
 * Customer self-cancel. Allowed only before the order ships (CLAUDE.md §16) —
 * enforced server-side, not just hidden in the UI. Re-reads and re-checks the
 * order INSIDE the transaction so two concurrent cancels can't both restock,
 * and restocks each line as the exact inverse of the creation decrement.
 */
export async function cancelMyOrder(
  userId: string,
  id: string,
  reason?: string,
): Promise<OrderView> {
  const session = await mongoose.startSession();
  try {
    let result: OrderView | null = null;
    await session.withTransaction(async () => {
      const order = await Order.findOne({ _id: id, user: userId }).session(session);
      if (!order) throw ApiError.notFound('Order not found.');
      if ((NON_CANCELLABLE_ORDER_STATUSES as string[]).includes(order.orderStatus)) {
        throw ApiError.conflict('This order can no longer be cancelled.');
      }

      for (const item of order.items) {
        await ProductVariant.updateOne(
          { _id: item.variant },
          { $inc: { stock: item.quantity } },
          { session },
        );
      }

      order.orderStatus = ORDER_STATUS.CANCELLED;
      order.cancelledAt = new Date();
      if (reason) order.cancelReason = reason;
      order.statusHistory.push({
        status: ORDER_STATUS.CANCELLED,
        changedAt: new Date(),
        note: reason ? `Cancelled by customer: ${reason}` : 'Cancelled by customer',
      });
      await order.save({ session });
      result = order.toJSON() as unknown as OrderView;
    });

    if (!result) throw ApiError.internal('Order could not be cancelled.');
    return result;
  } finally {
    await session.endSession();
  }
}

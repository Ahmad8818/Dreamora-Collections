import type { OrderStatus, PaymentStatus, PaymentMethodType } from '../constants/order.js';
import type { VariantAttribute } from './catalog.js';
import type { ShippingQuote } from './shipping.js';
import type { PaymentVerification } from './payment.js';

/**
 * Order domain types shared across server, admin, and client. These mirror the
 * API's post-`toJSON` shape (`id` string, ISO date strings), NOT the raw
 * Mongoose document. Order status and payment status are two INDEPENDENT fields
 * (CLAUDE.md §16). See DOCS/ORDERS.md.
 */

/** Snapshot of the delivery address at time of purchase (never a live ref). */
export interface ShippingAddressSnapshot {
  fullName: string;
  phone: string;
  houseNo: string;
  street: string;
  city: string;
  province: string;
  postalCode?: string;
}

/**
 * A purchased line — a full snapshot of what the customer bought (name, image,
 * attributes, sku, unit price, weight), never a live Product/ProductVariant
 * reference, so a later catalog edit can't rewrite order history (CLAUDE.md §7).
 */
export interface OrderItem {
  /** ObjectId string of the product this line was created from. */
  product: string;
  /** ObjectId string of the sellable variant. */
  variant: string;
  productName: string;
  productImage?: string;
  sku: string;
  attributes: VariantAttribute[];
  unitPrice: number;
  quantity: number;
  weightKg: number;
  lineTotal: number;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  changedAt: string;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  /** ObjectId string of the owning customer. */
  user: string;
  items: OrderItem[];
  subtotal: number;
  shippingCharge: number;
  discountAmount: number;
  total: number;
  shippingAddress: ShippingAddressSnapshot;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethodType: PaymentMethodType;
  /**
   * The manual-payment proof, when one exists. An ObjectId string on a bare
   * order read; the populated `PaymentVerification` object when the server
   * populates it (e.g. order detail). Absent for COD and for manual orders
   * before any proof is submitted.
   */
  paymentVerification?: string | PaymentVerification;
  statusHistory: OrderStatusHistoryEntry[];
  orderNotes?: string;
  cancelledAt?: string;
  cancelReason?: string;
  createdAt: string;
  updatedAt: string;
}

// ── Cart validation response (POST /api/cart/validate) ──────────────────────

/** Why a cart line is not fully purchasable, or null when it is fine. */
export type CartLineIssue = 'unavailable' | 'out_of_stock' | 'limited_stock';

/**
 * A cart line after server-side pricing + availability checks. The server is
 * authoritative on `unitPrice`, `maxAvailable`, and `available`; the client
 * compares the returned `unitPrice` to its cached price to surface a "price
 * updated" notice (there is no server-side price-changed flag — the server
 * price simply wins).
 */
export interface ValidatedCartLine {
  variantId: string;
  productId: string;
  slug: string;
  productName: string;
  productImage?: string;
  sku: string;
  attributes: VariantAttribute[];
  /** Server truth — the variant's current price. */
  unitPrice: number;
  /** What the client asked for. */
  requestedQty: number;
  /** Current stock (the most that can be bought right now). */
  maxAvailable: number;
  /** `min(requestedQty, maxAvailable)`, or 0 when unavailable. */
  effectiveQty: number;
  /** `unitPrice × effectiveQty`. */
  lineTotal: number;
  /** True when variant + product are active and at least 1 is in stock. */
  available: boolean;
  /** True when `requestedQty` was reduced to fit available stock. */
  quantityAdjusted: boolean;
  issue: CartLineIssue | null;
}

export interface ValidatedCart {
  lines: ValidatedCartLine[];
  /** Sum of the AVAILABLE lines' `lineTotal`s (unavailable lines contribute 0). */
  subtotal: number;
  /** Live shipping quote for the supplied city (or the store default). */
  shipping: ShippingQuote;
  /** `subtotal + shipping.charge` (no discount in v1). */
  estimatedTotal: number;
  hasUnavailableItems: boolean;
  hasAdjustments: boolean;
}

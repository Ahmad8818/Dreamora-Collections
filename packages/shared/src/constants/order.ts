/**
 * Order status and payment status are tracked as two independent fields
 * on the Order model — see CLAUDE.md §16 and DOCS/ORDERS.md for the
 * rationale. Never combine these into a single enum.
 */
export const ORDER_STATUS = {
  NEW: 'NEW',
  CONFIRMED: 'CONFIRMED',
  PROCESSING: 'PROCESSING',
  SHIPPED: 'SHIPPED',
  OUT_FOR_DELIVERY: 'OUT_FOR_DELIVERY',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
} as const;
export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

export const PAYMENT_STATUS = {
  PENDING: 'PENDING',
  VERIFICATION_PENDING: 'VERIFICATION_PENDING',
  PAID: 'PAID',
  REJECTED: 'REJECTED',
} as const;
export type PaymentStatus = (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

export const PAYMENT_METHOD_TYPE = {
  COD: 'COD',
  BANK_TRANSFER: 'BANK_TRANSFER',
  EASYPAISA: 'EASYPAISA',
  JAZZCASH: 'JAZZCASH',
} as const;
export type PaymentMethodType =
  (typeof PAYMENT_METHOD_TYPE)[keyof typeof PAYMENT_METHOD_TYPE];

/**
 * Lifecycle of a customer-submitted manual-payment proof (the
 * `PaymentVerification` record), tracked independently of the order's
 * `PaymentStatus`. A proof starts PENDING; an admin later marks it VERIFIED or
 * REJECTED (Phase 10). The customer may resubmit while REJECTED. See §15.
 */
export const PAYMENT_VERIFICATION_STATUS = {
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
} as const;
export type PaymentVerificationStatus =
  (typeof PAYMENT_VERIFICATION_STATUS)[keyof typeof PAYMENT_VERIFICATION_STATUS];

/**
 * The three manual methods that require the customer to submit a transaction
 * ID + screenshot and enter VERIFICATION_PENDING until an admin verifies them
 * (CLAUDE.md §15). COD is the only method needing no verification.
 */
export const MANUAL_PAYMENT_METHOD_TYPES: PaymentMethodType[] = [
  PAYMENT_METHOD_TYPE.BANK_TRANSFER,
  PAYMENT_METHOD_TYPE.EASYPAISA,
  PAYMENT_METHOD_TYPE.JAZZCASH,
];

/** True for every method except COD — i.e. the manual-verification methods. */
export function paymentRequiresVerification(type: PaymentMethodType): boolean {
  return type !== PAYMENT_METHOD_TYPE.COD;
}

/** Order statuses at or after which a customer may no longer self-cancel. */
export const NON_CANCELLABLE_ORDER_STATUSES: OrderStatus[] = [
  ORDER_STATUS.SHIPPED,
  ORDER_STATUS.OUT_FOR_DELIVERY,
  ORDER_STATUS.DELIVERED,
  ORDER_STATUS.CANCELLED,
];

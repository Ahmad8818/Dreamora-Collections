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

/** Order statuses at or after which a customer may no longer self-cancel. */
export const NON_CANCELLABLE_ORDER_STATUSES: OrderStatus[] = [
  ORDER_STATUS.SHIPPED,
  ORDER_STATUS.OUT_FOR_DELIVERY,
  ORDER_STATUS.DELIVERED,
  ORDER_STATUS.CANCELLED,
];

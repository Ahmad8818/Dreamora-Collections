import clsx from 'clsx';
import type { OrderStatus, PaymentStatus } from '@dreamora/shared';

/**
 * Presentational status pills for orders. Order status and payment status are
 * two INDEPENDENT fields (CLAUDE.md §16), so they render as two separate
 * badges with their own colour maps — green for the terminal-good states
 * (Delivered / Paid), red for the terminal-bad ones (Cancelled / Rejected),
 * amber while payment is awaited, navy/indigo through fulfilment. Labels are
 * human-readable; the raw enum values never reach the customer. One definition
 * reused by the orders list and the order-detail page.
 */

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: 'New',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Processing',
  SHIPPED: 'Shipped',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

const ORDER_STATUS_TONES: Record<OrderStatus, string> = {
  NEW: 'bg-navy/10 text-navy',
  CONFIRMED: 'bg-navy/10 text-navy',
  PROCESSING: 'bg-sky-100 text-sky-800',
  SHIPPED: 'bg-indigo-100 text-indigo-800',
  OUT_FOR_DELIVERY: 'bg-indigo-100 text-indigo-800',
  DELIVERED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-700',
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Payment pending',
  VERIFICATION_PENDING: 'Awaiting verification',
  PAID: 'Paid',
  REJECTED: 'Payment rejected',
};

const PAYMENT_STATUS_TONES: Record<PaymentStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  VERIFICATION_PENDING: 'bg-amber-100 text-amber-800',
  PAID: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-700',
};

const PILL =
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={clsx(PILL, ORDER_STATUS_TONES[status])}>{ORDER_STATUS_LABELS[status]}</span>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={clsx(PILL, PAYMENT_STATUS_TONES[status])}>{PAYMENT_STATUS_LABELS[status]}</span>
  );
}

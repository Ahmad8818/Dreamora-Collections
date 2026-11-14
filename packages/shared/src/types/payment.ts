import type { PaymentMethodType, PaymentVerificationStatus } from '../constants/order.js';

/**
 * Payment-method domain types shared across server, admin, and client. Mirror
 * the API's post-`toJSON` shape (`id` string, ISO date strings). Account
 * fields are optional because COD carries none; the manual methods carry the
 * details a customer needs to pay. See CLAUDE.md §15 and DOCS/PAYMENTS.md.
 */
export interface PaymentMethod {
  id: string;
  type: PaymentMethodType;
  label: string;
  accountTitle?: string;
  accountNumber?: string;
  iban?: string;
  /** Cloudinary secure_url of a payment QR, if any. */
  qrImage?: string;
  instructions?: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * A customer-submitted manual-payment proof (Bank Transfer / Easypaisa /
 * JazzCash). Mirrors the API's post-`toJSON` shape. The `order` is an ObjectId
 * string; `screenshotUrl` is a Cloudinary secure_url. Created/updated by the
 * customer submitting proof (Phase 9); `status`/`verifiedAt`/`adminNote` are
 * driven by the admin verify/reject flow (Phase 10). See CLAUDE.md §15.
 */
export interface PaymentVerification {
  id: string;
  /** ObjectId string of the order this proof belongs to (one per order). */
  order: string;
  paymentMethodType: PaymentMethodType;
  transactionId: string;
  amountPaid: number;
  /** Cloudinary secure_url of the uploaded payment screenshot. */
  screenshotUrl: string;
  status: PaymentVerificationStatus;
  verifiedAt?: string;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

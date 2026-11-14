import { z } from 'zod';

/**
 * Customer manual-payment proof submission (CLAUDE.md §15). For a Bank
 * Transfer / Easypaisa / JazzCash order the customer supplies a transaction /
 * reference id and the amount they paid; the screenshot itself rides the same
 * multipart request as a file (validated by the `upload` multer middleware,
 * uploaded to Cloudinary), so it is NOT a Zod field here — this schema only
 * covers the accompanying text fields. Admin verify/reject is Phase 10.
 *
 * `amountPaid` is coerced from the multipart string body. The server stays the
 * authority: it re-checks the order is owned, manual, and awaiting verification
 * before accepting the proof.
 */
export const submitPaymentProofSchema = z.object({
  transactionId: z
    .string()
    .trim()
    .min(3, 'Enter the transaction / reference ID')
    .max(100, 'Transaction ID is too long'),
  amountPaid: z.coerce
    .number({ invalid_type_error: 'Enter the amount you paid' })
    .min(0, 'Amount cannot be negative'),
});
export type SubmitPaymentProofInput = z.infer<typeof submitPaymentProofSchema>;

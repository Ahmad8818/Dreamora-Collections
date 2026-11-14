import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { keepPreviousData } from '@tanstack/react-query';
import type {
  Order,
  OrderListQuery,
  CreateOrderInput,
  SubmitPaymentProofInput,
  PaginatedResult,
} from '@dreamora/shared';

import { apiGet, apiPost } from '../lib/http';
import { queryKeys } from '../lib/queryKeys';
import { useToast } from '../components/common/Toast';
import { normalizeApiError } from '../lib/apiError';

/**
 * Customer order hooks (Phase 9). Reads are ownership-scoped server-side (a
 * foreign order id → 404). Creation, cancellation, and payment-proof
 * submission are all server-authoritative on money/stock/status — the client
 * never sends totals (CLAUDE.md §9/§13/§16).
 */

/** Paginated "my orders" list. */
export function useOrders(query: OrderListQuery) {
  return useQuery({
    queryKey: queryKeys.orders(query),
    queryFn: () => apiGet<PaginatedResult<Order>>('/orders', { params: query }),
    placeholderData: keepPreviousData,
  });
}

/** A single owned order (also the post-checkout confirmation + tracking view). */
export function useOrder(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.order(id ?? ''),
    queryFn: () => apiGet<Order>(`/orders/${id}`),
    enabled: Boolean(id),
  });
}

/**
 * Place an order. On success the caller clears the cart and navigates to the
 * order detail; errors (400 unavailable / 409 stock changed / inactive method)
 * are surfaced inline by the checkout page via `normalizeApiError`, so there is
 * no toast here. Invalidates the orders list so it appears immediately.
 */
export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOrderInput) => apiPost<Order>('/orders', input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

/** Customer self-cancel (allowed only before SHIPPED; server enforces + restocks). */
export function useCancelOrder() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      apiPost<Order>(`/orders/${id}/cancel`, { reason }),
    onSuccess: (order) => {
      void qc.invalidateQueries({ queryKey: queryKeys.order(order.id) });
      void qc.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Order cancelled.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

/**
 * Submit manual-payment proof (transaction id + amount + screenshot) as one
 * multipart request. The screenshot rides in the `screenshot` field; axios sets
 * the multipart boundary automatically for a FormData body. On success the
 * order gains its linked PaymentVerification and stays VERIFICATION_PENDING
 * (admin verify/reject is Phase 10).
 */
export function useSubmitPaymentProof() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({
      orderId,
      input,
      file,
    }: {
      orderId: string;
      input: SubmitPaymentProofInput;
      file: File;
    }) => {
      const form = new FormData();
      form.append('transactionId', input.transactionId);
      form.append('amountPaid', String(input.amountPaid));
      form.append('screenshot', file);
      return apiPost<Order>(`/orders/${orderId}/payment-proof`, form);
    },
    onSuccess: (order) => {
      void qc.invalidateQueries({ queryKey: queryKeys.order(order.id) });
      toast.success('Payment proof submitted. We will verify it shortly.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  PaymentMethod,
  CreatePaymentMethodInput,
  UpdatePaymentMethodInput,
  ReorderPaymentMethodsInput,
} from '@dreamora/shared';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/http';
import { queryKeys } from '@/lib/queryKeys';
import { useToast } from '@/components/common/Toast';
import { normalizeApiError } from '@/lib/apiError';

/**
 * Payment-method API hooks (CLAUDE.md §15). The admin list returns every
 * method (active or not) ordered by sortOrder; methods are few and reordered
 * as a set, so there is no pagination. Backend 409 (duplicate type) and 400
 * (a manual method left with no way to pay it) surface via the toast; forms
 * may also read `fieldErrors` to map the 400 onto the account-number field.
 */

export function usePaymentMethods() {
  return useQuery({
    queryKey: queryKeys.paymentMethods,
    queryFn: () => apiGet<PaymentMethod[]>('/admin/payment-methods'),
  });
}

export function useCreatePaymentMethod() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: CreatePaymentMethodInput) =>
      apiPost<PaymentMethod>('/admin/payment-methods', input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.paymentMethods });
      toast.success('Payment method created.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useUpdatePaymentMethod() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdatePaymentMethodInput }) =>
      apiPatch<PaymentMethod>(`/admin/payment-methods/${id}`, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.paymentMethods });
      toast.success('Payment method updated.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useDeletePaymentMethod() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (id: string) => apiDelete<null>(`/admin/payment-methods/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.paymentMethods });
      toast.success('Payment method deleted.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useReorderPaymentMethods() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: ReorderPaymentMethodsInput) =>
      apiPatch<PaymentMethod[]>('/admin/payment-methods/reorder', input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.paymentMethods });
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

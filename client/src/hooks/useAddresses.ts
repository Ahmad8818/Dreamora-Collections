import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Address, CreateAddressInput, UpdateAddressInput } from '@dreamora/shared';

import { apiDelete, apiGet, apiPatch, apiPost } from '../lib/http';
import { queryKeys } from '../lib/queryKeys';
import { useToast } from '../components/common/Toast';
import { normalizeApiError } from '../lib/apiError';

/**
 * Saved-address hooks (Phase 9). All ops are ownership-scoped server-side; the
 * server owns default handling (first address is default; promoting one unsets
 * the others; deleting the default promotes the next). Every mutation
 * invalidates the address list so the UI reflects the server's single source of
 * truth. Saved addresses never rewrite past order snapshots.
 */
export function useAddresses() {
  return useQuery({
    queryKey: queryKeys.addresses(),
    queryFn: () => apiGet<Address[]>('/addresses'),
  });
}

export function useCreateAddress() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: CreateAddressInput) => apiPost<Address>('/addresses', input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.addresses() });
      toast.success('Address saved.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useUpdateAddress() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateAddressInput }) =>
      apiPatch<Address>(`/addresses/${id}`, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.addresses() });
      toast.success('Address updated.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useDeleteAddress() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (id: string) => apiDelete<null>(`/addresses/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.addresses() });
      toast.success('Address deleted.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useSetDefaultAddress() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (id: string) => apiPatch<Address>(`/addresses/${id}/default`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.addresses() });
      toast.success('Default address updated.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

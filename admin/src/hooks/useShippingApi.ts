import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ShippingSettings,
  ShippingRule,
  UpdateShippingSettingsInput,
  CreateShippingRuleInput,
  UpdateShippingRuleInput,
} from '@dreamora/shared';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/http';
import { queryKeys } from '@/lib/queryKeys';
import { useToast } from '@/components/common/Toast';
import { normalizeApiError } from '@/lib/apiError';

/**
 * Shipping API hooks (CLAUDE.md §14). Two concerns: the singleton store
 * default charge, and the list of per-city override rules. Both mutate rarely
 * and are read as a whole set, so there is no pagination. A 409 from the
 * server (duplicate city) is surfaced via the toast below.
 */

export function useShippingSettings() {
  return useQuery({
    queryKey: queryKeys.shippingSettings,
    queryFn: () => apiGet<ShippingSettings>('/admin/shipping/settings'),
  });
}

export function useUpdateShippingSettings() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: UpdateShippingSettingsInput) =>
      apiPatch<ShippingSettings>('/admin/shipping/settings', input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.shippingSettings });
      toast.success('Default shipping charge updated.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useShippingRules() {
  return useQuery({
    queryKey: queryKeys.shippingRules,
    queryFn: () => apiGet<ShippingRule[]>('/admin/shipping/rules'),
  });
}

export function useCreateShippingRule() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: CreateShippingRuleInput) =>
      apiPost<ShippingRule>('/admin/shipping/rules', input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.shippingRules });
      toast.success('Shipping rule created.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useUpdateShippingRule() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateShippingRuleInput }) =>
      apiPatch<ShippingRule>(`/admin/shipping/rules/${id}`, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.shippingRules });
      toast.success('Shipping rule updated.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useDeleteShippingRule() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (id: string) => apiDelete<null>(`/admin/shipping/rules/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.shippingRules });
      toast.success('Shipping rule deleted.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

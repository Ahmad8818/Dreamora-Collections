import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import type { CreateVariantInput, ProductVariant, UpdateVariantInput } from '@dreamora/shared';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/http';
import { queryKeys } from '@/lib/queryKeys';
import { useToast } from '@/components/common/Toast';
import { normalizeApiError } from '@/lib/apiError';

/**
 * Variant API hooks. Listing is always scoped to one product. Because the
 * server recomputes the parent product's `startingPrice` from its active
 * variants on every variant write, each mutation invalidates the variant list,
 * the product detail, and every product list — otherwise a stale price lingers.
 * The productId is threaded through mutation variables (updates/deletes don't
 * carry it in the body) purely so we know what to invalidate.
 */
function invalidateForProduct(qc: QueryClient, productId: string) {
  void qc.invalidateQueries({ queryKey: queryKeys.variants(productId) });
  void qc.invalidateQueries({ queryKey: queryKeys.product(productId) });
  void qc.invalidateQueries({ queryKey: queryKeys.products });
}

export function useProductVariants(productId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.variants(productId ?? '__none__'),
    queryFn: () =>
      apiGet<ProductVariant[]>('/admin/variants', { params: { productId } }),
    enabled: Boolean(productId),
  });
}

export function useCreateVariant() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: CreateVariantInput) => apiPost<ProductVariant>('/admin/variants', input),
    onSuccess: (_data, variables) => {
      invalidateForProduct(qc, variables.product);
      toast.success('Variant created.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useUpdateVariant() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; productId: string; input: UpdateVariantInput }) =>
      apiPatch<ProductVariant>(`/admin/variants/${id}`, input),
    onSuccess: (_data, variables) => {
      invalidateForProduct(qc, variables.productId);
      toast.success('Variant updated.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useDeleteVariant() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id }: { id: string; productId: string }) =>
      apiDelete<null>(`/admin/variants/${id}`),
    onSuccess: (_data, variables) => {
      invalidateForProduct(qc, variables.productId);
      toast.success('Variant deleted.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AdminProductQuery,
  CreateProductInput,
  PaginatedResult,
  Product,
  ProductWithVariants,
  UpdateProductInput,
} from '@dreamora/shared';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/http';
import { queryKeys } from '@/lib/queryKeys';
import { useToast } from '@/components/common/Toast';
import { normalizeApiError } from '@/lib/apiError';

/**
 * Product API hooks. The admin list is server-paginated/filtered/sorted; we
 * keep the previous page's data visible while the next page loads so the table
 * does not flash empty. Detail returns ProductWithVariants (variants embedded).
 * `startingPrice` is derived server-side from active variants, so any variant
 * change must invalidate both product lists and the affected detail — that
 * lives in useVariantsApi.
 */
export function useProducts(query: AdminProductQuery) {
  return useQuery({
    queryKey: queryKeys.productList(query),
    queryFn: () => apiGet<PaginatedResult<Product>>('/admin/products', { params: query }),
    placeholderData: keepPreviousData,
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.product(id ?? '__new__'),
    queryFn: () => apiGet<ProductWithVariants>(`/admin/products/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: CreateProductInput) => apiPost<Product>('/admin/products', input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.products });
      toast.success('Product created.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateProductInput }) =>
      apiPatch<Product>(`/admin/products/${id}`, input),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: queryKeys.products });
      void qc.invalidateQueries({ queryKey: queryKeys.product(variables.id) });
      toast.success('Product updated.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (id: string) => apiDelete<null>(`/admin/products/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.products });
      toast.success('Product deleted.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

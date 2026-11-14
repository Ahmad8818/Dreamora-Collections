import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  Category,
  CreateCategoryInput,
  ReorderCategoriesInput,
  UpdateCategoryInput,
} from '@dreamora/shared';
import { apiDelete, apiGet, apiPatch, apiPost } from '@/lib/http';
import { queryKeys } from '@/lib/queryKeys';
import { useToast } from '@/components/common/Toast';
import { normalizeApiError } from '@/lib/apiError';

/**
 * Category API hooks. The admin list endpoint returns the full ordered array
 * (categories are few and are reordered as a set), so there is no pagination
 * here. Every mutation invalidates the single categories key; forms may also
 * read `normalizeApiError(...).fieldErrors` to map a 409 slug clash onto the
 * field, but the toast below is the baseline feedback for all callers.
 */
export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => apiGet<Category[]>('/admin/categories'),
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: CreateCategoryInput) => apiPost<Category>('/admin/categories', input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.categories });
      toast.success('Category created.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useUpdateCategory() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateCategoryInput }) =>
      apiPatch<Category>(`/admin/categories/${id}`, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.categories });
      toast.success('Category updated.');
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (id: string) => apiDelete<null>(`/admin/categories/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.categories });
      toast.success('Category deleted.');
    },
    // A 409 here means products are still assigned — surfaced verbatim.
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

export function useReorderCategories() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (input: ReorderCategoriesInput) =>
      apiPatch<Category[]>('/admin/categories/reorder', input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.categories });
    },
    onError: (error) => toast.error(normalizeApiError(error).message),
  });
}

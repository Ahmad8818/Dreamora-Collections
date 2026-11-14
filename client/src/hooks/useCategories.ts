import { useQuery } from '@tanstack/react-query';
import type { Category } from '@dreamora/shared';

import { apiGet } from '../lib/http';
import { queryKeys } from '../lib/queryKeys';

/**
 * Storefront category hooks. `GET /api/categories` returns the active,
 * display-ordered list (NOT paginated); `GET /api/categories/:slug` returns a
 * single active category (404 if missing/inactive). Categories change rarely,
 * so they get a longer stale time.
 */

const FIVE_MINUTES = 5 * 60 * 1000;

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories(),
    queryFn: () => apiGet<Category[]>('/categories'),
    staleTime: FIVE_MINUTES,
  });
}

export function useCategory(slug: string | undefined) {
  return useQuery({
    queryKey: queryKeys.category(slug ?? ''),
    queryFn: () => apiGet<Category>(`/categories/${slug}`),
    enabled: Boolean(slug),
    staleTime: FIVE_MINUTES,
  });
}

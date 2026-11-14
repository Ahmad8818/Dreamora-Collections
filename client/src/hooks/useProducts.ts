import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type {
  PaginatedResult,
  Product,
  ProductWithVariants,
  PublicProductQuery,
} from '@dreamora/shared';

import { apiGet } from '../lib/http';
import { queryKeys } from '../lib/queryKeys';

/**
 * Storefront product hooks. `GET /api/products` returns a
 * `PaginatedResult<Product>` (list `category` is a string id, not populated);
 * `GET /api/products/:slug` returns a `ProductWithVariants` (category populated
 * to `{id,name,slug}`, variants active-only sorted price ascending). The list
 * keeps the previous page's data visible while the next page loads.
 */

export function useProducts(query: PublicProductQuery) {
  return useQuery({
    queryKey: queryKeys.products(query),
    queryFn: () => apiGet<PaginatedResult<Product>>('/products', { params: query }),
    placeholderData: keepPreviousData,
  });
}

export function useProduct(slug: string | undefined) {
  return useQuery({
    queryKey: queryKeys.product(slug ?? ''),
    queryFn: () => apiGet<ProductWithVariants>(`/products/${slug}`),
    enabled: Boolean(slug),
  });
}

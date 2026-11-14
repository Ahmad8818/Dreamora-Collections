import { useQuery } from '@tanstack/react-query';
import type { ShippingQuote } from '@dreamora/shared';

import { apiGet } from '../lib/http';
import { queryKeys } from '../lib/queryKeys';

/**
 * Live shipping quote from the server (the sole authority on the charge —
 * CLAUDE.md §14). `city` optional; when omitted or unknown the store default is
 * returned. Passing a 1-char city would 400, so we only send `city` when it has
 * at least 2 characters. Used for the storefront delivery info line; the Cart
 * page gets its authoritative shipping figure from `POST /cart/validate`.
 */
export function useShippingQuote(city?: string) {
  const trimmed = city?.trim();
  const usableCity = trimmed && trimmed.length >= 2 ? trimmed : undefined;

  return useQuery({
    queryKey: queryKeys.shippingQuote(usableCity),
    queryFn: () =>
      apiGet<ShippingQuote>('/shipping/quote', {
        params: usableCity ? { city: usableCity } : undefined,
      }),
    staleTime: 5 * 60 * 1000,
  });
}

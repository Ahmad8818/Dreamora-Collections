import { useMutation } from '@tanstack/react-query';
import type { ValidatedCart, ValidateCartInput } from '@dreamora/shared';

import { apiPost } from '../lib/http';

/**
 * `POST /api/cart/validate` — server-authoritative re-pricing + availability
 * check for the current cart (CLAUDE.md §13). It NEVER 400s on a bad line; it
 * flags each line (`unavailable`/`out_of_stock`/`limited_stock`), merges
 * duplicate variant ids, and returns the subtotal of available lines, a live
 * shipping quote, and the estimated total. The client reconciles its cached
 * cart against this truth (price-updated notices, quantity adjustments,
 * removals). Nothing is reserved.
 */
export function useValidateCart() {
  return useMutation({
    mutationFn: (input: ValidateCartInput) => apiPost<ValidatedCart>('/cart/validate', input),
  });
}

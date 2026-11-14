import { useQuery } from '@tanstack/react-query';
import type { PaymentMethod } from '@dreamora/shared';

import { apiGet } from '../lib/http';
import { queryKeys } from '../lib/queryKeys';

/**
 * Public list of active payment methods (COD + any configured manual methods),
 * display-ordered by the admin. Used by the checkout payment step to render the
 * method radios and, for a manual method, its account details / QR / instructions.
 * The server is the authority on which methods exist and their verification
 * semantics (CLAUDE.md §15) — checkout submits the chosen method's id.
 */
export function usePaymentMethods() {
  return useQuery({
    queryKey: queryKeys.paymentMethods(),
    queryFn: () => apiGet<PaymentMethod[]>('/payment-methods'),
    staleTime: 5 * 60 * 1000,
  });
}

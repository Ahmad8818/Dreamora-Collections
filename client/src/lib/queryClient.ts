import { QueryClient } from '@tanstack/react-query';

/**
 * Single TanStack Query client for the storefront. Import this instance
 * everywhere instead of instantiating a new QueryClient per page.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

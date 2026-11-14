import type { AdminProductQuery } from '@dreamora/shared';

/**
 * Central query-key factory for TanStack Query. One place to define keys so
 * invalidation stays consistent and typo-free.
 *
 * Note the deliberate split between the product LIST namespace (`['products',
 * ...]`) and product DETAIL (`['product', id]`): invalidating all list views
 * after a mutation must not clobber an open detail cache, and vice versa. A
 * variant change invalidates BOTH the detail (embedded variants changed) and
 * the lists (server recomputes `startingPrice`).
 */
export const queryKeys = {
  categories: ['categories'] as const,
  category: (id: string) => ['categories', id] as const,

  /** Prefix used to invalidate every product list regardless of filters. */
  products: ['products'] as const,
  productList: (query: AdminProductQuery) => ['products', query] as const,
  product: (id: string) => ['product', id] as const,

  variants: (productId: string) => ['variants', productId] as const,

  // Phase 6 — shipping + payment configuration.
  shippingSettings: ['shipping', 'settings'] as const,
  shippingRules: ['shipping', 'rules'] as const,
  paymentMethods: ['payment-methods'] as const,
};

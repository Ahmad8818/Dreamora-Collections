import type { PublicProductQuery, OrderListQuery } from '@dreamora/shared';

/**
 * Central query-key factory (`as const` tuples) so cache reads/writes/
 * invalidations reference the same keys everywhere. Storefront scope: public
 * catalog + shipping quote (Phase 8) plus the authenticated customer areas —
 * current user, orders, saved addresses, and payment methods (Phase 9).
 * Mirrors the admin `queryKeys` pattern.
 */
export const queryKeys = {
  categories: () => ['categories'] as const,
  category: (slug: string) => ['category', slug] as const,
  products: (query: PublicProductQuery) => ['products', query] as const,
  product: (slug: string) => ['product', slug] as const,
  shippingQuote: (city: string | undefined) => ['shipping-quote', city ?? null] as const,
  // Phase 9 — authenticated customer.
  currentUser: () => ['current-user'] as const,
  paymentMethods: () => ['payment-methods'] as const,
  addresses: () => ['addresses'] as const,
  orders: (query: OrderListQuery) => ['orders', query] as const,
  order: (id: string) => ['order', id] as const,
} as const;

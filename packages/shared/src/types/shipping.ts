/**
 * Shipping domain types shared across server, admin, and client. These mirror
 * the API's post-`toJSON` shape (`id` string, ISO date strings), not the raw
 * Mongoose document. See CLAUDE.md §14 and DOCS/SHIPPING.md.
 */

/** Singleton store-wide default charge, used when no city rule matches. */
export interface ShippingSettings {
  id: string;
  defaultCharge: number;
  createdAt: string;
  updatedAt: string;
}

/** A per-city override. `city` is stored lowercase/trimmed. */
export interface ShippingRule {
  id: string;
  city: string;
  charge: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Result of resolving the shipping charge for a city (the server is the sole
 * authority). `isDefault` is true when no active city rule matched and the
 * store default was used; `city` echoes the resolved city or null when none
 * was supplied.
 */
export interface ShippingQuote {
  city: string | null;
  charge: number;
  isDefault: boolean;
}

/**
 * Pure whole-PKR integer money math (CLAUDE.md §5 shared utils). Prices are
 * whole PKR with no minor unit — see `formatPKR`. Defined once here and reused
 * by the server as the AUTHORITATIVE total calculation on every order write and
 * by the client for display-only estimates, so the two can never drift.
 *
 * The server is always the sole authority on the amounts persisted to an order
 * (CLAUDE.md §9/§14): the client may call these for a live estimate, but
 * checkout recomputes every figure server-side from the database and ignores
 * any total the client submits.
 */

/** A single line's total: unit price × quantity. */
export function computeLineTotal(unitPrice: number, quantity: number): number {
  return unitPrice * quantity;
}

/** Sum of all line totals. */
export function computeSubtotal(lineTotals: number[]): number {
  return lineTotals.reduce((sum, n) => sum + n, 0);
}

/**
 * Final order total. Discounts are not implemented in v1 (`discountAmount` is
 * always 0 — deals/coupons are Phase 12), but the parameter is here so the
 * formula never has to change when they land. Clamped at 0 so a future discount
 * can never produce a negative total.
 */
export function computeOrderTotal(input: {
  subtotal: number;
  shippingCharge: number;
  discountAmount?: number;
}): number {
  const { subtotal, shippingCharge, discountAmount = 0 } = input;
  return Math.max(0, subtotal + shippingCharge - discountAmount);
}

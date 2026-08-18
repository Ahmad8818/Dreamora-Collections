/**
 * Format a numeric amount (in whole PKR — no minor unit) for display.
 * e.g. formatPKR(3499) -> "Rs. 3,499"
 */
export function formatPKR(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString('en-PK')}`;
}

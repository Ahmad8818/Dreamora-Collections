/**
 * Dreamora Collections brand palette.
 * Single source of truth — Tailwind configs in `admin` and `client`
 * both read from this file so the two apps never drift apart on brand color.
 *
 * Recommended visual balance: 60% ivory/white, 25% navy, 10% beige, 5% gold.
 * Gold is an accent color — use it sparingly.
 */
export const BRAND_COLORS = {
  navy: '#071A2F',
  gold: '#C9A45C',
  ivory: '#FAF7F1',
  beige: '#F1EBDD',
  charcoal: '#222222',
  white: '#FFFFFF',
} as const;

export type BrandColorName = keyof typeof BRAND_COLORS;

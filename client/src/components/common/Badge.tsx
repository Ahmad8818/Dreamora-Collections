import clsx from 'clsx';
import type { ReactNode } from 'react';

/**
 * Small status pill. Tones map to storefront states derived from REAL data
 * (a struck compare-at price → "Sale", variant stock → "Low stock"/"Sold
 * out"). No fabricated badges.
 */
export type BadgeTone = 'sale' | 'lowStock' | 'soldOut' | 'neutral' | 'gold';

const TONE_CLASSES: Record<BadgeTone, string> = {
  sale: 'bg-gold text-navy',
  lowStock: 'bg-amber-100 text-amber-800',
  soldOut: 'bg-charcoal/80 text-white',
  neutral: 'bg-beige text-charcoal',
  gold: 'bg-navy text-gold',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

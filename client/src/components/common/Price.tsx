import clsx from 'clsx';
import { formatPKR } from '@dreamora/shared';

/**
 * Renders a price with an optional struck-through compare-at ("was") price and
 * a computed discount. All figures come from real variant data — the server is
 * authoritative on price; this only formats. `compareAtPrice` is only shown
 * when it is strictly greater than `price` (the same invariant the variant
 * schema enforces).
 */
export function Price({
  price,
  compareAtPrice,
  size = 'md',
  className,
}: {
  price: number;
  compareAtPrice?: number | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  // Narrow compareAtPrice to a number inside the conditional so the arithmetic
  // and formatting below are type-safe under strict mode.
  const sale =
    compareAtPrice != null && compareAtPrice > price
      ? {
          was: formatPKR(compareAtPrice),
          pct: Math.round(((compareAtPrice - price) / compareAtPrice) * 100),
        }
      : null;

  const priceSize = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-sm' : 'text-lg';
  const wasSize = size === 'lg' ? 'text-base' : 'text-xs';

  return (
    <div className={clsx('flex flex-wrap items-baseline gap-x-2 gap-y-1', className)}>
      <span className={clsx('font-semibold text-navy', priceSize)}>{formatPKR(price)}</span>
      {sale && (
        <>
          <span className={clsx('text-charcoal/50 line-through', wasSize)}>{sale.was}</span>
          <span className="rounded-full bg-gold/15 px-2 py-0.5 text-xs font-semibold text-navy">
            −{sale.pct}%
          </span>
        </>
      )}
    </div>
  );
}

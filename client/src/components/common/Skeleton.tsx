import clsx from 'clsx';

/**
 * Shimmer placeholder block for loading states (product grids, detail page).
 * Compose several to sketch a card's layout while data is in flight.
 */
export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('animate-pulse rounded-md bg-beige/70', className)} />;
}

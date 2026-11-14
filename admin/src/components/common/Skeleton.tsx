import { clsx } from 'clsx';

/**
 * Loading placeholder block. Compose several with explicit sizes to mirror the
 * shape of the content being loaded (table rows, cards, etc.).
 */
export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('animate-pulse rounded bg-beige/70', className)} />;
}

import clsx from 'clsx';
import type { ReactNode } from 'react';

/**
 * Surface primitive for the storefront: white card on the ivory background,
 * soft beige border, subtle rounding. `interactive` adds a hover lift for
 * clickable cards (e.g. product cards).
 */
export function Card({
  children,
  className,
  interactive = false,
}: {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  return (
    <div
      className={clsx(
        'overflow-hidden rounded-xl border border-beige bg-white',
        interactive && 'transition-shadow duration-200 hover:shadow-lg',
        className,
      )}
    >
      {children}
    </div>
  );
}

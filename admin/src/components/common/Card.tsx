import type { HTMLAttributes, ReactNode } from 'react';
import { clsx } from 'clsx';

/**
 * Generic surface container — white card on the ivory canvas with the beige
 * hairline border used throughout the admin panel. Compose freely; pass
 * `className` for padding/layout at the call site.
 */
interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function Card({ children, className, ...rest }: CardProps) {
  return (
    <div
      className={clsx('rounded-lg border border-beige bg-white shadow-sm', className)}
      {...rest}
    >
      {children}
    </div>
  );
}

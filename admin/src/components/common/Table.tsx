import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { clsx } from 'clsx';

/**
 * Lightweight styled table primitives. Every admin list (categories, products,
 * variants, later orders/customers) composes these instead of restyling a raw
 * <table> per page. Horizontal scroll is handled by the wrapper so narrow
 * viewports never break the layout.
 */
export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className={clsx('w-full border-collapse text-sm', className)}>{children}</table>
    </div>
  );
}

export function Thead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b border-beige text-left text-xs font-medium uppercase tracking-wide text-charcoal/55">
      {children}
    </thead>
  );
}

export function Tbody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-beige/70">{children}</tbody>;
}

interface TrProps extends HTMLAttributes<HTMLTableRowElement> {
  children: ReactNode;
}

export function Tr({ children, className, ...rest }: TrProps) {
  return (
    <tr className={clsx('transition-colors hover:bg-ivory/60', className)} {...rest}>
      {children}
    </tr>
  );
}

interface ThProps extends ThHTMLAttributes<HTMLTableCellElement> {
  children?: ReactNode;
}

export function Th({ children, className, ...rest }: ThProps) {
  return (
    <th className={clsx('whitespace-nowrap px-4 py-3 font-medium', className)} {...rest}>
      {children}
    </th>
  );
}

interface TdProps extends TdHTMLAttributes<HTMLTableCellElement> {
  children?: ReactNode;
}

export function Td({ children, className, ...rest }: TdProps) {
  return (
    <td className={clsx('px-4 py-3 align-middle text-charcoal', className)} {...rest}>
      {children}
    </td>
  );
}

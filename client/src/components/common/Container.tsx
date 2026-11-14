import clsx from 'clsx';
import type { ReactNode } from 'react';

/**
 * Centered max-width page wrapper with responsive horizontal padding. Used by
 * the shell, every page section, Navbar and Footer so the storefront keeps one
 * consistent content width and gutter.
 */
export function Container({
  children,
  className,
  as: Tag = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'header' | 'footer' | 'nav' | 'main';
}) {
  return (
    <Tag className={clsx('mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8', className)}>
      {children}
    </Tag>
  );
}

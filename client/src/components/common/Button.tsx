import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { clsx } from 'clsx';

/**
 * The one Button used across the entire storefront. Every page imports
 * this instead of hand-rolling its own <button> styling — see
 * CLAUDE.md §5 shared-code rule. (Admin has its own copy of this same
 * primitive in admin/src/components/common — the two apps intentionally
 * do not share React components, only the underlying brand tokens.)
 */
type ButtonVariant = 'primary' | 'secondary' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary: 'bg-navy text-white hover:bg-navy/90',
  secondary: 'bg-gold text-navy hover:bg-gold/90',
  ghost: 'bg-transparent text-navy border border-navy hover:bg-navy/5',
};

export function Button({ variant = 'primary', className, children, ...rest }: ButtonProps) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center rounded-md px-5 py-2.5 text-sm font-medium tracking-wide',
        'transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
        VARIANT_STYLES[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { clsx } from 'clsx';

/**
 * The one Button used across the entire admin panel. Every admin page
 * imports this instead of hand-rolling its own <button> styling — see
 * CLAUDE.md §5 shared-code rule.
 */
type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary: 'bg-navy text-white hover:bg-navy/90',
  secondary: 'bg-beige text-charcoal hover:bg-beige/80',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  ghost: 'bg-transparent text-navy hover:bg-navy/5',
};

export function Button({ variant = 'primary', className, children, ...rest }: ButtonProps) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium',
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

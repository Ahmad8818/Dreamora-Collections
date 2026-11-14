import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { clsx } from 'clsx';

/**
 * The one Button used across the entire storefront. Every page imports
 * this instead of hand-rolling its own <button> styling — see
 * CLAUDE.md §5 shared-code rule. (Admin has its own copy of this same
 * primitive in admin/src/components/common — the two apps intentionally
 * do not share React components, only the underlying brand tokens.)
 *
 * `isLoading` shows a spinner and disables the button (used by the checkout,
 * auth, and address forms); `size` scales the padding; `danger` is the
 * destructive variant used by ConfirmDialog.
 */
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  children: ReactNode;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary: 'bg-navy text-white hover:bg-navy/90',
  secondary: 'bg-gold text-navy hover:bg-gold/90',
  ghost: 'bg-transparent text-navy border border-navy hover:bg-navy/5',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3 text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      disabled={disabled || isLoading}
      className={clsx(
        'inline-flex items-center justify-center rounded-md font-medium tracking-wide',
        'transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
        VARIANT_STYLES[variant],
        SIZE_STYLES[size],
        className,
      )}
      {...rest}
    >
      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

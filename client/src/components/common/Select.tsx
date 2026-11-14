import { forwardRef, type SelectHTMLAttributes } from 'react';
import clsx from 'clsx';

/**
 * Storefront native select primitive (Shop sort control, checkout province,
 * etc.). Native `<select>` keeps it accessible and dependency-free; styled to
 * match Input. `invalid` switches the border to the error color for RHF fields.
 */
export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, invalid, children, ...props },
  ref,
) {
  return (
    <select
      ref={ref}
      className={clsx(
        'w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-charcoal',
        'focus:border-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
        'disabled:cursor-not-allowed disabled:opacity-50',
        invalid ? 'border-red-400' : 'border-navy/20',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
});

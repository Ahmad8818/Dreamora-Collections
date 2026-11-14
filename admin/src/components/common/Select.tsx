import { forwardRef } from 'react';
import type { SelectHTMLAttributes } from 'react';
import { clsx } from 'clsx';

/**
 * Native select styled to match Input, `forwardRef` for React Hook Form.
 * Callers pass <option> children.
 */
interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, invalid, children, ...rest },
  ref,
) {
  return (
    <select
      ref={ref}
      className={clsx(
        'w-full rounded-md border bg-white px-3 py-2 text-sm text-charcoal shadow-sm',
        'focus:outline-none focus:ring-2 focus:ring-gold/60',
        'disabled:cursor-not-allowed disabled:bg-beige/40',
        invalid ? 'border-red-400' : 'border-beige',
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  );
});

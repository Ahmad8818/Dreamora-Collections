import { forwardRef, type InputHTMLAttributes } from 'react';
import clsx from 'clsx';

/**
 * Storefront text input primitive. One definition, imported everywhere (search
 * box, city field, price filters, auth + checkout + address forms). Uses the
 * brand gold focus ring shared with Button. `invalid` switches the border to
 * the error color for React Hook Form fields.
 */
export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, invalid, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={clsx(
        'w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-charcoal/40',
        'focus:border-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
        'disabled:cursor-not-allowed disabled:opacity-50',
        invalid ? 'border-red-400' : 'border-navy/20',
        className,
      )}
      {...props}
    />
  );
});

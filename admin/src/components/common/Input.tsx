import { forwardRef } from 'react';
import type { InputHTMLAttributes } from 'react';
import { clsx } from 'clsx';

/**
 * The one text input for the admin panel. `forwardRef` so it drops straight
 * into React Hook Form via `{...register('field')}`. Set `invalid` to render
 * the error border (FormField wires this from the field error).
 */
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, invalid, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      className={clsx(
        'w-full rounded-md border bg-white px-3 py-2 text-sm text-charcoal shadow-sm',
        'placeholder:text-charcoal/40 focus:outline-none focus:ring-2 focus:ring-gold/60',
        'disabled:cursor-not-allowed disabled:bg-beige/40',
        invalid ? 'border-red-400' : 'border-beige',
        className,
      )}
      {...rest}
    />
  );
});

import { forwardRef } from 'react';
import type { TextareaHTMLAttributes } from 'react';
import { clsx } from 'clsx';

/**
 * Multi-line text input, `forwardRef` for React Hook Form. Matches Input's
 * styling so forms read consistently.
 */
interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, invalid, rows = 4, ...rest },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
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

import { forwardRef } from 'react';
import type { TextareaHTMLAttributes } from 'react';
import clsx from 'clsx';

/**
 * Multi-line text input, `forwardRef` for React Hook Form (order notes,
 * cancel reason). Matches Input's styling so forms read consistently.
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
        'w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-charcoal placeholder:text-charcoal/40 shadow-sm',
        'focus:border-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold',
        'disabled:cursor-not-allowed disabled:opacity-50',
        invalid ? 'border-red-400' : 'border-navy/20',
        className,
      )}
      {...rest}
    />
  );
});

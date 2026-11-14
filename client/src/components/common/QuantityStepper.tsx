import { Minus, Plus } from 'lucide-react';
import clsx from 'clsx';

/**
 * Bounded quantity control. `min` defaults to 1, `max` bounds by available
 * stock. Buttons disable at the bounds; the input is read-only (change via the
 * buttons) to keep the value inside `[min, max]` without extra parsing logic.
 */
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max,
  size = 'md',
  disabled = false,
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md';
  disabled?: boolean;
}) {
  const canDec = !disabled && value > min;
  const canInc = !disabled && (max == null || value < max);
  const btn = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  const box = size === 'sm' ? 'w-9 text-sm' : 'w-12 text-base';

  return (
    <div className="inline-flex items-center rounded-md border border-navy/20 bg-white">
      <button
        type="button"
        onClick={() => canDec && onChange(value - 1)}
        disabled={!canDec}
        aria-label="Decrease quantity"
        className={clsx(
          'flex items-center justify-center text-navy transition-colors hover:bg-navy/5 disabled:cursor-not-allowed disabled:opacity-30',
          btn,
        )}
      >
        <Minus className="h-4 w-4" />
      </button>
      <span className={clsx('text-center font-medium tabular-nums text-charcoal', box)}>
        {value}
      </span>
      <button
        type="button"
        onClick={() => canInc && onChange(value + 1)}
        disabled={!canInc}
        aria-label="Increase quantity"
        className={clsx(
          'flex items-center justify-center text-navy transition-colors hover:bg-navy/5 disabled:cursor-not-allowed disabled:opacity-30',
          btn,
        )}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

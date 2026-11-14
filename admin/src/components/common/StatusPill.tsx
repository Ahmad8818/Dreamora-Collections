import type { ReactNode } from 'react';
import { clsx } from 'clsx';

/**
 * Small status pill used for active/inactive flags, stock levels, payment and
 * order states, etc. Tone maps to a muted brand-appropriate color pair.
 */
export type PillTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'gold';

interface StatusPillProps {
  tone?: PillTone;
  children: ReactNode;
  className?: string;
}

const TONE_STYLES: Record<PillTone, string> = {
  neutral: 'bg-beige text-charcoal/70',
  success: 'bg-green-100 text-green-800',
  warning: 'bg-amber-100 text-amber-800',
  danger: 'bg-red-100 text-red-700',
  info: 'bg-blue-100 text-blue-800',
  gold: 'bg-gold/15 text-navy',
};

export function StatusPill({ tone = 'neutral', children, className }: StatusPillProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        TONE_STYLES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

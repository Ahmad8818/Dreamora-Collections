import { Loader2 } from 'lucide-react';
import clsx from 'clsx';

/** Spinning indicator for inline/button loading states. */
export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={clsx('h-5 w-5 animate-spin text-navy', className)} />;
}

/**
 * Full-viewport centered loader — used while the customer session is
 * bootstrapping (silent refresh) before we know whether they are logged in.
 */
export function FullScreenLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory">
      <Spinner className="h-8 w-8 text-navy" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

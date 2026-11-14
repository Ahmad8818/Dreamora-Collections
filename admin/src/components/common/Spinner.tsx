import { Loader2 } from 'lucide-react';
import { clsx } from 'clsx';

/**
 * The single spinner used across the admin panel. Wraps lucide's Loader2 with
 * a spin animation. Size/color are controlled by the caller via className
 * (e.g. `h-5 w-5 text-navy`).
 */
export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={clsx('animate-spin', className)} aria-hidden="true" />;
}

/**
 * Full-viewport centered loader — used while the session is bootstrapping
 * (silent refresh) before we know whether the user is logged in.
 */
export function FullScreenLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory">
      <Spinner className="h-8 w-8 text-navy" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

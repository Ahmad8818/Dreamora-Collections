import { Link } from 'react-router-dom';
import clsx from 'clsx';

/**
 * Brand lockup. Two variants because the supplied logo PNG
 * (`/dreamora-logo.png`) has a DARK navy/gold background (not transparent):
 *
 *  - `wordmark` — a typographic lockup (Playfair "Dreamora" + gold
 *    "Collections") that sits cleanly on the light ivory Navbar and auth
 *    screens.
 *  - `image` — the actual logo asset, rendered on DARK surfaces only (the navy
 *    Footer), where its background blends in. Also used for the favicon + OG
 *    image (see index.html).
 *
 * When a transparent-background logo is supplied later it can replace the
 * wordmark in the Navbar as a one-file swap.
 */
export function Logo({
  variant = 'wordmark',
  to = '/',
  className,
  imgClassName,
}: {
  variant?: 'wordmark' | 'image';
  to?: string;
  className?: string;
  imgClassName?: string;
}) {
  const content =
    variant === 'image' ? (
      <img
        src="/dreamora-logo.png"
        alt="Dreamora Collections"
        className={clsx('h-14 w-auto object-contain', imgClassName)}
      />
    ) : (
      <span className="font-display text-2xl leading-none tracking-tight">
        <span className="text-navy">Dreamora</span>{' '}
        <span className="text-gold">Collections</span>
      </span>
    );

  return (
    <Link to={to} aria-label="Dreamora Collections — home" className={clsx('inline-flex items-center', className)}>
      {content}
    </Link>
  );
}

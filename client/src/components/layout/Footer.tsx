import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { formatPKR } from '@dreamora/shared';

import { useCategories } from '../../hooks/useCategories';
import { useShippingQuote } from '../../hooks/useShippingQuote';
import { Logo } from '../common/Logo';
import { Container } from '../common/Container';

/**
 * Storefront footer on the navy brand surface (where the dark-background logo
 * image sits correctly). Shows the brand promise, real category links, a real
 * store-default delivery figure (`GET /shipping/quote`, no city → default), an
 * optional WhatsApp link, and the copyright line.
 */
export function Footer() {
  const { data: categories } = useCategories();
  const { data: quote } = useShippingQuote();
  const year = new Date().getFullYear();
  const whatsapp = import.meta.env.VITE_WHATSAPP_NUMBER?.replace(/[^\d]/g, '');

  return (
    <footer className="mt-16 bg-navy text-ivory">
      <Container className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo variant="image" imgClassName="h-16" />
          <p className="max-w-xs text-sm leading-relaxed text-ivory/70">
            Affordable Luxury — Premium Fabric — Pakistani Designs — Fast Delivery.
          </p>
        </div>

        <div>
          <h3 className="mb-4 font-display text-lg text-gold">Shop</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/shop" className="text-ivory/70 transition-colors hover:text-gold">
                All Products
              </Link>
            </li>
            {(categories ?? []).map((cat) => (
              <li key={cat.id}>
                <Link
                  to={`/shop/${cat.slug}`}
                  className="text-ivory/70 transition-colors hover:text-gold"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-display text-lg text-gold">Help</h3>
          <ul className="space-y-2 text-sm text-ivory/70">
            <li>
              <Link to="/cart" className="transition-colors hover:text-gold">
                Your Cart
              </Link>
            </li>
            {quote && (
              <li>
                Delivery from{' '}
                <span className="font-medium text-ivory">{formatPKR(quote.charge)}</span> across
                Pakistan
              </li>
            )}
            <li>Returns &amp; exchanges via support</li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-display text-lg text-gold">Contact</h3>
          {whatsapp ? (
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-ivory/70 transition-colors hover:text-gold"
            >
              <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
            </a>
          ) : (
            <p className="text-sm text-ivory/70">Reach us via WhatsApp support.</p>
          )}
        </div>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col items-center justify-between gap-2 py-5 text-xs text-ivory/50 sm:flex-row">
          <span>© {year} Dreamora Collections. Pakistan.</span>
          <span>Affordable luxury for every Pakistani home.</span>
        </Container>
      </div>
    </footer>
  );
}

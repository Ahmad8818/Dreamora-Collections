import { Link } from 'react-router-dom';
import { Lock, ArrowLeft } from 'lucide-react';

import { Container } from '../components/common/Container';
import { Button } from '../components/common/Button';

/**
 * Checkout placeholder. The real checkout flow — authentication gate, address
 * capture, payment-method selection, order creation via `POST /api/orders`
 * (server re-validates stock/price/shipping and decrements atomically) — lands
 * in Phase 9. This page exists so the Cart "Proceed to Checkout" CTA isn't dead.
 */
export function Checkout() {
  return (
    <Container className="flex flex-col items-center py-24 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-navy/5 text-gold">
        <Lock className="h-7 w-7" />
      </div>
      <h1 className="font-display text-3xl text-navy">Checkout is almost ready</h1>
      <p className="mt-3 max-w-md text-charcoal/70">
        Secure checkout — sign in, delivery details, and payment — opens in the next step of
        our launch. Your cart is saved and waiting for you.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link to="/cart">
          <Button variant="secondary">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to cart
          </Button>
        </Link>
        <Link to="/shop">
          <Button variant="primary">Continue shopping</Button>
        </Link>
      </div>
    </Container>
  );
}

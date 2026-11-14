import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

import { Container } from '../components/common/Container';
import { Button } from '../components/common/Button';

/** 404 — catch-all route. */
export function NotFound() {
  return (
    <Container className="flex flex-col items-center py-24 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-navy/5 text-gold">
        <Compass className="h-7 w-7" />
      </div>
      <p className="font-display text-5xl text-navy">404</p>
      <h1 className="mt-2 font-display text-2xl text-navy">Page not found</h1>
      <p className="mt-3 max-w-md text-charcoal/70">
        The page you&apos;re looking for doesn&apos;t exist or has moved.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link to="/">
          <Button variant="primary">Back to home</Button>
        </Link>
        <Link to="/shop">
          <Button variant="secondary">Browse the shop</Button>
        </Link>
      </div>
    </Container>
  );
}

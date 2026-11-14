import { Link } from 'react-router-dom';
import { ImageIcon } from 'lucide-react';
import type { Product } from '@dreamora/shared';
import { formatPKR } from '@dreamora/shared';

import { Card } from '../common/Card';
import { Badge } from '../common/Badge';

/**
 * Product grid card. Uses only list-endpoint data (`GET /products` returns
 * Product WITHOUT variants), so it shows the denormalized `startingPrice`
 * ("from Rs. X"). A null `startingPrice` means no active sellable variant →
 * shown as unavailable. Sale/stock badges that need variant data live on the
 * product detail page.
 */
export function ProductCard({ product }: { product: Product }) {
  const cover = product.images[0];
  const available = product.startingPrice != null;

  return (
    <Link to={`/product/${product.slug}`} className="group block">
      <Card interactive className="h-full">
        <div className="relative aspect-[4/5] overflow-hidden bg-beige">
          {cover ? (
            <img
              src={cover}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-navy/20">
              <ImageIcon className="h-10 w-10" />
            </div>
          )}
          {!available && (
            <div className="absolute left-3 top-3">
              <Badge tone="soldOut">Unavailable</Badge>
            </div>
          )}
        </div>
        <div className="space-y-1 p-4">
          <h3 className="line-clamp-2 text-sm font-medium text-charcoal group-hover:text-navy">
            {product.name}
          </h3>
          {available ? (
            <p className="text-base font-semibold text-navy">
              <span className="text-xs font-normal text-charcoal/50">from </span>
              {formatPKR(product.startingPrice as number)}
            </p>
          ) : (
            <p className="text-sm text-charcoal/50">Currently unavailable</p>
          )}
        </div>
      </Card>
    </Link>
  );
}

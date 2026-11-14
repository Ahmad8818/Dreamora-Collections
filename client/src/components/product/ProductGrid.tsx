import type { Product } from '@dreamora/shared';

import { ProductCard } from './ProductCard';
import { Card } from '../common/Card';
import { Skeleton } from '../common/Skeleton';

/**
 * Responsive product grid. Renders loading skeletons while `loading`, then the
 * real product cards. Empty handling is left to the caller (Home vs Shop show
 * different empty states).
 */
export function ProductGrid({
  products,
  loading = false,
  skeletonCount = 8,
}: {
  products: Product[];
  loading?: boolean;
  skeletonCount?: number;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <Card key={i}>
            <Skeleton className="aspect-[4/5] w-full rounded-none" />
            <div className="space-y-2 p-4">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}

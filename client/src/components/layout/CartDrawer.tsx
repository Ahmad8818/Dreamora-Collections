import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShoppingBag } from 'lucide-react';
import { formatPKR, computeLineTotal } from '@dreamora/shared';

import { useCart } from '../../features/cart/CartContext';
import { Drawer } from '../common/Drawer';
import { Button } from '../common/Button';
import { QuantityStepper } from '../common/QuantityStepper';
import { EmptyState } from '../common/EmptyState';

/**
 * Slide-in mini-cart. Renders the client-owned cart lines (display snapshots)
 * for instant feedback after Add-to-Cart. Prices shown here are the cached
 * display prices; the Cart page revalidates against the server for authoritative
 * totals before checkout.
 */
export function CartDrawer() {
  const { items, itemCount, subtotal, setQty, removeItem, isDrawerOpen, closeDrawer } = useCart();
  const navigate = useNavigate();

  const go = (path: string) => {
    closeDrawer();
    navigate(path);
  };

  return (
    <Drawer
      open={isDrawerOpen}
      onClose={closeDrawer}
      title={`Your Cart${itemCount > 0 ? ` (${itemCount})` : ''}`}
      footer={
        items.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-charcoal/70">Subtotal</span>
              <span className="font-semibold text-navy">{formatPKR(subtotal)}</span>
            </div>
            <p className="text-xs text-charcoal/50">
              Shipping is calculated at checkout based on your city.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="ghost" onClick={() => go('/cart')}>
                View cart
              </Button>
              <Button variant="primary" onClick={() => go('/checkout')}>
                Checkout
              </Button>
            </div>
          </div>
        ) : undefined
      }
    >
      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Browse our collections and add something you love."
          action={
            <Button variant="secondary" onClick={() => go('/shop')}>
              Start shopping
            </Button>
          }
        />
      ) : (
        <ul className="divide-y divide-beige">
          {items.map((line) => (
            <li key={line.variantId} className="flex gap-3 py-4">
              <Link
                to={`/product/${line.productSlug}`}
                onClick={closeDrawer}
                className="h-20 w-16 shrink-0 overflow-hidden rounded-md bg-beige"
              >
                {line.image ? (
                  <img
                    src={line.image}
                    alt={line.productName}
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link
                  to={`/product/${line.productSlug}`}
                  onClick={closeDrawer}
                  className="truncate text-sm font-medium text-navy hover:underline"
                >
                  {line.productName}
                </Link>
                {line.attributes.length > 0 && (
                  <p className="mt-0.5 truncate text-xs text-charcoal/50">
                    {line.attributes.map((a) => `${a.group}: ${a.value}`).join(' · ')}
                  </p>
                )}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <QuantityStepper
                    size="sm"
                    value={line.quantity}
                    onChange={(q) => setQty(line.variantId, q)}
                  />
                  <span className="text-sm font-semibold text-navy">
                    {formatPKR(computeLineTotal(line.unitPrice, line.quantity))}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeItem(line.variantId)}
                aria-label={`Remove ${line.productName}`}
                className="self-start text-charcoal/40 transition-colors hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}

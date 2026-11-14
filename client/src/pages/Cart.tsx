import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2, AlertTriangle, ImageIcon, ArrowRight } from 'lucide-react';
import { formatPKR, computeLineTotal } from '@dreamora/shared';

import { useCart } from '../features/cart/CartContext';
import { useValidateCart } from '../hooks/useValidateCart';
import { Container } from '../components/common/Container';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { QuantityStepper } from '../components/common/QuantityStepper';
import { EmptyState } from '../components/common/EmptyState';
import { Badge } from '../components/common/Badge';
import { Spinner } from '../components/common/Spinner';

/**
 * Cart page. The client cart (localStorage) is the source of truth for WHAT is
 * in the cart; `POST /cart/validate` is the authority on price + availability
 * (CLAUDE.md §13). We re-validate whenever the lines or city change, then
 * surface the server's verdict per line — price-updated notices, quantity
 * adjustments, and unavailable items — and show the server subtotal + live
 * shipping estimate + estimated total. Nothing is reserved. Checkout is Phase 9.
 */
export function Cart() {
  const navigate = useNavigate();
  const { items, setQty, removeItem } = useCart();
  const [city, setCity] = useState('');
  const { mutate, data: validated, isPending } = useValidateCart();

  // Re-validate against the server whenever the lines or city change. `items`
  // is a stable reference from the cart context (new only when lines change)
  // and `mutate` is stable, so this re-runs exactly on a real cart/city change.
  useEffect(() => {
    if (items.length === 0) return;
    const trimmed = city.trim();
    mutate({
      items: items.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      ...(trimmed.length >= 2 ? { city: trimmed } : {}),
    });
  }, [items, city, mutate]);

  const serverLines = useMemo(
    () => new Map((validated?.lines ?? []).map((l) => [l.variantId, l])),
    [validated],
  );

  const priceChanged = useMemo(
    () =>
      items.some((l) => {
        const s = serverLines.get(l.variantId);
        return s != null && s.available && s.unitPrice !== l.unitPrice;
      }),
    [items, serverLines],
  );

  if (items.length === 0) {
    return (
      <Container className="py-16">
        <h1 className="mb-8 font-display text-3xl text-navy">Your Cart</h1>
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Discover premium bedsheets, comforters, and covers crafted for Pakistani homes."
          action={
            <Link to="/shop">
              <Button variant="primary">Browse the shop</Button>
            </Link>
          }
        />
      </Container>
    );
  }

  const subtotal = validated?.subtotal ?? null;
  const shipping = validated?.shipping ?? null;
  const estimatedTotal = validated?.estimatedTotal ?? null;
  const nothingPurchasable = validated != null && validated.subtotal <= 0;

  return (
    <Container className="py-8 lg:py-10">
      <h1 className="mb-6 font-display text-3xl text-navy">Your Cart</h1>

      {/* Reconciliation notices */}
      {(priceChanged || validated?.hasAdjustments || validated?.hasUnavailableItems) && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm text-charcoal/80">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
          <div>
            <p className="font-medium text-navy">We updated your cart</p>
            <ul className="mt-1 list-inside list-disc text-charcoal/70">
              {priceChanged && <li>Some prices changed since you added them.</li>}
              {validated?.hasAdjustments && (
                <li>Some quantities were reduced to match available stock.</li>
              )}
              {validated?.hasUnavailableItems && (
                <li>Some items are no longer available and won&apos;t be ordered.</li>
              )}
            </ul>
          </div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Line items */}
        <div className="space-y-4">
          {items.map((line) => {
            const s = serverLines.get(line.variantId);
            const unitPrice = s?.available ? s.unitPrice : line.unitPrice;
            const lineTotal = s?.available
              ? s.lineTotal
              : computeLineTotal(line.unitPrice, line.quantity);
            const unavailable = s != null && !s.available;
            const linePriceChanged = s != null && s.available && s.unitPrice !== line.unitPrice;
            const attrText = line.attributes.map((a) => `${a.group}: ${a.value}`).join(' · ');

            return (
              <Card key={line.variantId} className="p-4">
                <div className="flex gap-4">
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-beige">
                    {line.image ? (
                      <img
                        src={line.image}
                        alt={line.productName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-navy/20">
                        <ImageIcon className="h-6 w-6" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          to={`/product/${line.productSlug}`}
                          className="font-medium text-navy hover:text-gold"
                        >
                          {line.productName}
                        </Link>
                        {attrText && <p className="mt-0.5 text-xs text-charcoal/50">{attrText}</p>}
                        <p className="mt-0.5 text-xs text-charcoal/40">SKU: {line.sku}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(line.variantId)}
                        className="rounded-md p-1.5 text-charcoal/40 transition-colors hover:bg-beige hover:text-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                        aria-label={`Remove ${line.productName}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Availability flags */}
                    {unavailable ? (
                      <div className="mt-2">
                        <Badge tone="soldOut">
                          {s?.issue === 'out_of_stock' ? 'Out of stock' : 'No longer available'}
                        </Badge>
                      </div>
                    ) : (
                      s?.quantityAdjusted && (
                        <p className="mt-2 text-xs text-gold">
                          Only {s.maxAvailable} available — quantity adjusted.
                        </p>
                      )
                    )}
                    {linePriceChanged && (
                      <p className="mt-1 text-xs text-charcoal/50">
                        Price updated to {formatPKR(unitPrice)}.
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between">
                      <QuantityStepper
                        value={line.quantity}
                        onChange={(q) => setQty(line.variantId, q)}
                        max={s?.available ? s.maxAvailable : undefined}
                        size="sm"
                        disabled={unavailable}
                      />
                      <div className="text-right">
                        <p className="font-semibold text-navy">{formatPKR(lineTotal)}</p>
                        <p className="text-xs text-charcoal/50">{formatPKR(unitPrice)} each</p>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Summary */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Card className="p-6">
            <h2 className="mb-4 font-display text-xl text-navy">Order Summary</h2>

            <label className="mb-1 block text-xs font-medium text-charcoal/60">
              Delivery city (for shipping estimate)
            </label>
            <Input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Lahore"
              className="mb-4"
            />

            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-charcoal/60">Subtotal</dt>
                <dd className="font-medium text-navy">
                  {subtotal != null ? formatPKR(subtotal) : <Spinner className="h-4 w-4" />}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-charcoal/60">
                  Shipping
                  {shipping && (
                    <span className="ml-1 text-xs text-charcoal/40">
                      ({shipping.isDefault ? 'standard' : shipping.city})
                    </span>
                  )}
                </dt>
                <dd className="font-medium text-navy">
                  {shipping != null ? formatPKR(shipping.charge) : '—'}
                </dd>
              </div>
              <div className="mt-2 flex justify-between border-t border-beige pt-3 text-base">
                <dt className="font-semibold text-navy">Estimated Total</dt>
                <dd className="font-semibold text-navy">
                  {estimatedTotal != null ? formatPKR(estimatedTotal) : '—'}
                </dd>
              </div>
            </dl>

            <Button
              variant="primary"
              className="mt-6 w-full py-3"
              onClick={() => navigate('/checkout')}
              disabled={isPending || nothingPurchasable}
            >
              Proceed to Checkout <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            {nothingPurchasable && (
              <p className="mt-2 text-center text-xs text-charcoal/50">
                None of your items are currently available.
              </p>
            )}
            <p className="mt-3 text-center text-xs text-charcoal/40">
              Shipping &amp; totals are confirmed at checkout.
            </p>
          </Card>
        </div>
      </div>
    </Container>
  );
}

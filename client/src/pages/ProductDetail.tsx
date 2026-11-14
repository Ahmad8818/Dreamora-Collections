import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, Check, ShoppingCart, PackageX } from 'lucide-react';
import type { ProductVariant } from '@dreamora/shared';

import { useProduct } from '../hooks/useProducts';
import { useCart } from '../features/cart/CartContext';
import { useToast } from '../components/common/Toast';
import { Container } from '../components/common/Container';
import { Button } from '../components/common/Button';
import { Price } from '../components/common/Price';
import { Badge } from '../components/common/Badge';
import { Skeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { QuantityStepper } from '../components/common/QuantityStepper';
import { ProductGallery } from '../components/product/ProductGallery';
import { VariantPicker } from '../components/product/VariantPicker';

/** Map a variant's attributes to `{ group: value }`. */
function attrMap(v: ProductVariant): Record<string, string> {
  const m: Record<string, string> = {};
  for (const a of v.attributes) m[a.group] = a.value;
  return m;
}

export function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { data: product, isLoading, isError } = useProduct(slug);
  const { addItem, openDrawer } = useCart();
  const toast = useToast();

  const [selected, setSelected] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);

  // Resolve the selection to a concrete active variant (all groups chosen).
  const resolvedVariant = useMemo<ProductVariant | null>(() => {
    if (!product) return null;
    const allSelected = product.variantGroups.every((g) => selected[g.name] !== undefined);
    if (!allSelected) return null;
    return (
      product.variants.find((v) => {
        const m = attrMap(v);
        return product.variantGroups.every((g) => m[g.name] === selected[g.name]);
      }) ?? null
    );
  }, [product, selected]);

  // Auto-select when there is exactly one variant; reset otherwise. `product`
  // is a stable react-query cache reference, so this re-runs only when the
  // fetched product actually changes.
  useEffect(() => {
    if (!product) return;
    if (product.variants.length === 1) {
      const only = product.variants[0];
      if (only) {
        const next: Record<string, string> = {};
        for (const a of only.attributes) next[a.group] = a.value;
        setSelected(next);
        return;
      }
    }
    setSelected({});
  }, [product]);

  // Reset quantity whenever the resolved variant changes.
  useEffect(() => {
    setQuantity(1);
  }, [resolvedVariant?.id]);

  if (isLoading) {
    return (
      <Container className="py-10">
        <div className="grid gap-10 lg:grid-cols-2">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-40" />
          </div>
        </div>
      </Container>
    );
  }

  if (isError || !product) {
    return (
      <Container className="py-16">
        <EmptyState
          icon={PackageX}
          title="Product not found"
          description="This product may have been removed or is no longer available."
          action={
            <Link to="/shop">
              <Button variant="secondary">Back to shop</Button>
            </Link>
          }
        />
      </Container>
    );
  }

  const category = typeof product.category === 'object' ? product.category : null;
  const galleryImages =
    resolvedVariant && resolvedVariant.images.length > 0 ? resolvedVariant.images : product.images;

  const displayPrice = resolvedVariant?.price ?? product.startingPrice;
  const displayCompareAt = resolvedVariant?.compareAtPrice ?? null;
  const stock = resolvedVariant?.stock ?? null;
  const lowThreshold = resolvedVariant?.lowStockThreshold ?? 0;

  const canAdd = resolvedVariant != null && (stock ?? 0) > 0;

  const addToCart = () => {
    if (!resolvedVariant || (resolvedVariant.stock ?? 0) <= 0) return;
    addItem({
      variantId: resolvedVariant.id,
      quantity,
      productSlug: product.slug,
      productName: product.name,
      image: resolvedVariant.images[0] ?? product.images[0],
      attributes: resolvedVariant.attributes,
      sku: resolvedVariant.sku,
      unitPrice: resolvedVariant.price,
    });
    openDrawer();
    toast.success(`${product.name} added to cart`);
  };

  const addLabel = !resolvedVariant
    ? 'Select options'
    : (stock ?? 0) <= 0
      ? 'Sold out'
      : 'Add to Cart';

  return (
    <Container className="py-8 lg:py-10">
      {/* Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-1 text-xs text-charcoal/50">
        <Link to="/" className="hover:text-navy">
          Home
        </Link>
        <ChevronRight className="h-3 w-3" />
        {category ? (
          <>
            <Link to={`/shop/${category.slug}`} className="hover:text-navy">
              {category.name}
            </Link>
            <ChevronRight className="h-3 w-3" />
          </>
        ) : (
          <>
            <Link to="/shop" className="hover:text-navy">
              Shop
            </Link>
            <ChevronRight className="h-3 w-3" />
          </>
        )}
        <span className="text-charcoal/70">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <ProductGallery images={galleryImages} alt={product.name} />

        <div>
          <h1 className="font-display text-3xl text-navy">{product.name}</h1>
          {product.shortDescription && (
            <p className="mt-2 text-charcoal/70">{product.shortDescription}</p>
          )}

          <div className="mt-4 flex items-center gap-3">
            {displayPrice != null ? (
              <Price price={displayPrice} compareAtPrice={displayCompareAt} size="lg" />
            ) : (
              <span className="text-charcoal/50">Currently unavailable</span>
            )}
            {!resolvedVariant && displayPrice != null && (
              <span className="text-xs text-charcoal/50">starting price</span>
            )}
          </div>

          {/* Stock status for the resolved variant */}
          {resolvedVariant && (
            <div className="mt-3">
              {(stock ?? 0) <= 0 ? (
                <Badge tone="soldOut">Sold out</Badge>
              ) : (stock ?? 0) <= lowThreshold ? (
                <Badge tone="lowStock">Only {stock} left</Badge>
              ) : (
                <span className="inline-flex items-center gap-1 text-sm text-emerald-700">
                  <Check className="h-4 w-4" /> In stock
                </span>
              )}
            </div>
          )}

          {/* Variant picker */}
          {product.variantGroups.length > 0 && (
            <div className="mt-6">
              <VariantPicker
                groups={product.variantGroups}
                variants={product.variants}
                selected={selected}
                onChange={(group, value) =>
                  setSelected((prev) => ({ ...prev, [group]: value }))
                }
              />
            </div>
          )}

          {/* Quantity + Add to cart */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <QuantityStepper
              value={quantity}
              onChange={setQuantity}
              max={stock ?? undefined}
              disabled={!canAdd}
            />
            <Button
              variant="primary"
              onClick={addToCart}
              disabled={!canAdd}
              className="px-7 py-3 text-base"
            >
              <ShoppingCart className="mr-2 h-5 w-5" /> {addLabel}
            </Button>
          </div>
          {resolvedVariant && (
            <p className="mt-2 text-xs text-charcoal/40">SKU: {resolvedVariant.sku}</p>
          )}

          {/* Product info sections */}
          <div className="mt-10 space-y-6 border-t border-beige pt-8">
            {product.description && (
              <section>
                <h2 className="mb-2 font-display text-lg text-navy">Description</h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-charcoal/70">
                  {product.description}
                </p>
              </section>
            )}
            {product.fabric && (
              <section>
                <h2 className="mb-1 font-display text-lg text-navy">Fabric</h2>
                <p className="text-sm text-charcoal/70">{product.fabric}</p>
              </section>
            )}
            {product.whatsIncluded.length > 0 && (
              <section>
                <h2 className="mb-2 font-display text-lg text-navy">What&apos;s Included</h2>
                <ul className="space-y-1 text-sm text-charcoal/70">
                  {product.whatsIncluded.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {product.careInstructions && (
              <section>
                <h2 className="mb-1 font-display text-lg text-navy">Care Instructions</h2>
                <p className="whitespace-pre-line text-sm text-charcoal/70">
                  {product.careInstructions}
                </p>
              </section>
            )}
          </div>
        </div>
      </div>
    </Container>
  );
}

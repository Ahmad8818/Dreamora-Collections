import { Link } from 'react-router-dom';
import { ArrowRight, Truck, Gem, MapPin, BadgeCheck, ImageIcon } from 'lucide-react';

import { useCategories } from '../hooks/useCategories';
import { useProducts } from '../hooks/useProducts';
import { Container } from '../components/common/Container';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Skeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { ProductGrid } from '../components/product/ProductGrid';

/**
 * Storefront home. Built ENTIRELY from real data — categories (`GET /categories`)
 * and newest products (`GET /products?sort=newest`). The hero is static on-brand
 * content (the brand promise), NOT a fabricated deal/banner: the dynamic hero
 * slider, announcement bar, and deals are Phase 12.
 */

const VALUES = [
  { icon: Gem, title: 'Premium Fabric', text: 'Carefully sourced, luxurious to the touch.' },
  { icon: MapPin, title: 'Pakistani Designs', text: 'Patterns made for Pakistani homes.' },
  { icon: Truck, title: 'Fast Delivery', text: 'Quick dispatch across Pakistan.' },
  { icon: BadgeCheck, title: 'Affordable Luxury', text: 'Elevated quality at a fair price.' },
];

export function Home() {
  const { data: categories, isLoading: catsLoading } = useCategories();
  const { data: newest, isLoading: productsLoading } = useProducts({ sort: 'newest', pageSize: 8 });

  return (
    <>
      {/* Hero — static, on-brand */}
      <section className="border-b border-beige bg-gradient-to-b from-white to-ivory">
        <Container className="flex flex-col items-center py-20 text-center lg:py-28">
          <span className="mb-4 inline-block rounded-full bg-gold/15 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-navy">
            Dreamora Collections
          </span>
          <h1 className="max-w-3xl font-display text-4xl leading-tight text-navy sm:text-5xl lg:text-6xl">
            Affordable Luxury for Every Pakistani Home
          </h1>
          <p className="mt-5 max-w-xl text-base text-charcoal/70 sm:text-lg">
            Premium fabric, refined Pakistani designs, and fast delivery — bedsheets,
            comforters, sofa &amp; cushion covers crafted to make your home feel like a retreat.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/shop">
              <Button variant="primary" className="px-7 py-3 text-base">
                Shop the Collection <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </Container>
      </section>

      {/* Categories */}
      <section className="py-14">
        <Container>
          <div className="mb-8 flex items-end justify-between">
            <div>
              <h2 className="font-display text-2xl text-navy sm:text-3xl">Shop by Category</h2>
              <p className="mt-1 text-sm text-charcoal/60">Find the perfect fit for every room.</p>
            </div>
            <Link
              to="/shop"
              className="hidden items-center gap-1 text-sm font-medium text-navy hover:text-gold sm:inline-flex"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {catsLoading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[3/2] w-full rounded-xl" />
              ))}
            </div>
          ) : categories && categories.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {categories.map((cat) => (
                <Link key={cat.id} to={`/shop/${cat.slug}`} className="group">
                  <Card interactive>
                    <div className="relative aspect-[3/2] overflow-hidden bg-beige">
                      {cat.image ? (
                        <img
                          src={cat.image}
                          alt={cat.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-navy/20">
                          <ImageIcon className="h-8 w-8" />
                        </div>
                      )}
                      <div className="absolute inset-0 flex items-end bg-gradient-to-t from-navy/60 to-transparent p-4">
                        <span className="font-display text-lg text-white">{cat.name}</span>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Collections coming soon"
              description="Our categories are being prepared. Please check back shortly."
            />
          )}
        </Container>
      </section>

      {/* New arrivals */}
      <section className="pb-16">
        <Container>
          <div className="mb-8 flex items-end justify-between">
            <div>
              <h2 className="font-display text-2xl text-navy sm:text-3xl">New Arrivals</h2>
              <p className="mt-1 text-sm text-charcoal/60">The latest additions to our collection.</p>
            </div>
            <Link
              to="/shop"
              className="hidden items-center gap-1 text-sm font-medium text-navy hover:text-gold sm:inline-flex"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {productsLoading ? (
            <ProductGrid products={[]} loading skeletonCount={8} />
          ) : newest && newest.items.length > 0 ? (
            <ProductGrid products={newest.items} />
          ) : (
            <EmptyState
              title="No products yet"
              description="New pieces are on their way. Please check back soon."
              action={
                <Link to="/shop">
                  <Button variant="secondary">Browse the shop</Button>
                </Link>
              }
            />
          )}
        </Container>
      </section>

      {/* Brand values */}
      <section className="border-t border-beige bg-white py-14">
        <Container>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v) => (
              <div key={v.title} className="flex flex-col items-center text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-navy/5 text-gold">
                  <v.icon className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg text-navy">{v.title}</h3>
                <p className="mt-1 text-sm text-charcoal/60">{v.text}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}

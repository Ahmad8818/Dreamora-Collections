import { useParams, useSearchParams } from 'react-router-dom';
import type { ProductSort, PublicProductQuery } from '@dreamora/shared';

import { useCategory } from '../hooks/useCategories';
import { useProducts } from '../hooks/useProducts';
import { Container } from '../components/common/Container';
import { EmptyState } from '../components/common/EmptyState';
import { Pagination } from '../components/common/Pagination';
import { ProductGrid } from '../components/product/ProductGrid';
import { ProductFilters, type ProductFilterValues } from '../components/product/ProductFilters';

/**
 * Shop / category listing. Canonical filter state lives in the URL: the
 * category comes from the path (`/shop/:categorySlug`), and
 * search/minPrice/maxPrice/sort/page come from search params — mapped onto
 * `publicProductQuerySchema` for `GET /products`. An unknown category slug
 * yields an empty page from the API (not an error), so we surface a friendly
 * empty state.
 */

const PAGE_SIZE = 12;

/** Parse a positive-number param; returns undefined for blank/invalid. */
function parseNum(v: string): number | undefined {
  if (v.trim() === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function isSort(v: string | null): v is ProductSort {
  return v === 'newest' || v === 'price_asc' || v === 'price_desc' || v === 'name_asc' || v === 'name_desc';
}

export function Shop() {
  const { categorySlug } = useParams<{ categorySlug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const searchStr = searchParams.get('search') ?? '';
  const minStr = searchParams.get('minPrice') ?? '';
  const maxStr = searchParams.get('maxPrice') ?? '';
  const sortParam = searchParams.get('sort');
  const sort: ProductSort = isSort(sortParam) ? sortParam : 'newest';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);

  const { data: category, isError: categoryError } = useCategory(categorySlug);

  const query: PublicProductQuery = {
    page,
    pageSize: PAGE_SIZE,
    sort,
    ...(categorySlug ? { category: categorySlug } : {}),
    ...(searchStr ? { search: searchStr } : {}),
    ...(parseNum(minStr) !== undefined ? { minPrice: parseNum(minStr) } : {}),
    ...(parseNum(maxStr) !== undefined ? { maxPrice: parseNum(maxStr) } : {}),
  };

  const { data, isLoading, isError } = useProducts(query);

  const filterValues: ProductFilterValues = {
    search: searchStr,
    minPrice: minStr,
    maxPrice: maxStr,
    sort,
  };

  const setParam = (sp: URLSearchParams, key: string, value: string) => {
    if (value) sp.set(key, value);
    else sp.delete(key);
  };

  const applyFilters = (next: { search: string; minPrice: string; maxPrice: string }) => {
    const sp = new URLSearchParams(searchParams);
    setParam(sp, 'search', next.search);
    setParam(sp, 'minPrice', next.minPrice);
    setParam(sp, 'maxPrice', next.maxPrice);
    sp.delete('page');
    setSearchParams(sp);
  };

  const changeSort = (nextSort: ProductSort) => {
    const sp = new URLSearchParams(searchParams);
    setParam(sp, 'sort', nextSort === 'newest' ? '' : nextSort);
    sp.delete('page');
    setSearchParams(sp);
  };

  const clearFilters = () => {
    const sp = new URLSearchParams(searchParams);
    for (const key of ['search', 'minPrice', 'maxPrice', 'page']) sp.delete(key);
    setSearchParams(sp);
  };

  const goToPage = (p: number) => {
    const sp = new URLSearchParams(searchParams);
    if (p <= 1) sp.delete('page');
    else sp.set('page', String(p));
    setSearchParams(sp);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const title = categorySlug ? (category?.name ?? 'Category') : 'All Products';
  const description = categorySlug ? category?.description : 'Browse our full collection.';
  const total = data?.totalItems ?? 0;

  return (
    <Container className="py-8 lg:py-10">
      <header className="mb-6">
        <h1 className="font-display text-3xl text-navy">{title}</h1>
        {description && <p className="mt-1 text-sm text-charcoal/60">{description}</p>}
        {!isLoading && !isError && (
          <p className="mt-1 text-xs text-charcoal/50">
            {total} {total === 1 ? 'product' : 'products'}
          </p>
        )}
      </header>

      <div className="mb-6">
        <ProductFilters
          values={filterValues}
          onApply={applyFilters}
          onSortChange={changeSort}
          onClear={clearFilters}
        />
      </div>

      {categorySlug && categoryError ? (
        <EmptyState
          title="Category not found"
          description="This collection may have been moved or is no longer available."
        />
      ) : isError ? (
        <EmptyState
          title="Couldn’t load products"
          description="Something went wrong loading this page. Please try again."
        />
      ) : isLoading ? (
        <ProductGrid products={[]} loading skeletonCount={PAGE_SIZE} />
      ) : data && data.items.length > 0 ? (
        <>
          <ProductGrid products={data.items} />
          <div className="mt-10">
            <Pagination page={data.page} totalPages={data.totalPages} onPageChange={goToPage} />
          </div>
        </>
      ) : (
        <EmptyState
          title="No products match your filters"
          description="Try adjusting your search or price range."
        />
      )}
    </Container>
  );
}

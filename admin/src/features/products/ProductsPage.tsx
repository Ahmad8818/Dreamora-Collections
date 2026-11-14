import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { AdminProductQuery, Product, ProductSort } from '@dreamora/shared';
import { DEFAULT_PAGE_SIZE, PRODUCT_SORT_OPTIONS, formatPKR } from '@dreamora/shared';
import { useDeleteProduct, useProducts } from '@/hooks/useProductsApi';
import { useCategories } from '@/hooks/useCategoriesApi';
import { PageHeader } from '@/components/common/PageHeader';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { Table, Tbody, Td, Th, Thead, Tr } from '@/components/common/Table';
import { StatusPill } from '@/components/common/StatusPill';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Spinner } from '@/components/common/Spinner';

type StatusFilter = 'all' | 'active' | 'inactive';

const SORT_LABELS: Record<ProductSort, string> = {
  newest: 'Newest first',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
  name_asc: 'Name: A to Z',
  name_desc: 'Name: Z to A',
};

/**
 * Admin product list. Filtering/sorting/paging are all server-side via
 * `useProducts(query)`; the search box is debounced so typing doesn't fire a
 * request per keystroke, and any filter change resets to page 1. Category names
 * are resolved from the categories query because the list payload returns the
 * category as an id (CLAUDE.md §5 — one fetch, reused). `startingPrice` is a
 * server-maintained denormalized value and may be null until a product has an
 * active variant.
 */
export function ProductsPage() {
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [sort, setSort] = useState<ProductSort>('newest');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  // Debounce the free-text search and reset to the first page when it changes.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const query = useMemo<AdminProductQuery>(() => {
    const next: AdminProductQuery = { page, pageSize: DEFAULT_PAGE_SIZE, sort };
    if (search) next.search = search;
    if (category) next.category = category;
    if (status !== 'all') next.status = status;
    return next;
  }, [page, sort, search, category, status]);

  const { data, isLoading, isError, isFetching } = useProducts(query);
  const { data: categories } = useCategories();
  const deleteProduct = useDeleteProduct();

  const categoryName = useMemo(() => {
    const map = new Map((categories ?? []).map((entry) => [entry.id, entry.name]));
    return (product: Product): string => {
      if (typeof product.category === 'object' && product.category) return product.category.name;
      return map.get(product.category) ?? '—';
    };
  }, [categories]);

  const products = data?.items ?? [];

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProduct.mutateAsync(deleteTarget.id);
    } catch {
      // Errors are surfaced as a toast by the hook.
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Create and manage the catalogue. Each product can define its own variant groups."
        actions={
          <Button onClick={() => navigate('/products/new')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New product
          </Button>
        }
      />

      <Card className="p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-beige p-4">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40"
              aria-hidden="true"
            />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search products by name…"
              className="pl-9"
              aria-label="Search products"
            />
          </div>
          <Select
            value={category}
            aria-label="Filter by category"
            className="w-auto min-w-[160px]"
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {(categories ?? []).map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name}
              </option>
            ))}
          </Select>
          <Select
            value={status}
            aria-label="Filter by status"
            className="w-auto min-w-[130px]"
            onChange={(event) => {
              setStatus(event.target.value as StatusFilter);
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
          <Select
            value={sort}
            aria-label="Sort products"
            className="w-auto min-w-[170px]"
            onChange={(event) => {
              setSort(event.target.value as ProductSort);
              setPage(1);
            }}
          >
            {PRODUCT_SORT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {SORT_LABELS[option]}
              </option>
            ))}
          </Select>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-sm text-charcoal/60">
            <Spinner /> Loading products…
          </div>
        ) : isError ? (
          <div className="py-16 text-center text-sm text-red-600">
            Could not load products. Please check the server connection and retry.
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={<Package className="h-6 w-6" aria-hidden="true" />}
            title="No products found"
            description={
              search || category || status !== 'all'
                ? 'No products match the current filters.'
                : 'Create your first product to start building the catalogue.'
            }
            action={
              <Button onClick={() => navigate('/products/new')}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                New product
              </Button>
            }
          />
        ) : (
          <>
            <div
              className={
                isFetching ? 'pointer-events-none opacity-60 transition-opacity' : 'transition-opacity'
              }
            >
              <Table>
                <Thead>
                  <Tr>
                    <Th>Product</Th>
                    <Th>Category</Th>
                    <Th>Starting price</Th>
                    <Th>Status</Th>
                    <Th className="text-right">Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {products.map((product) => (
                    <Tr key={product.id}>
                      <Td>
                        <button
                          type="button"
                          onClick={() => navigate(`/products/${product.id}`)}
                          className="flex items-center gap-3 text-left"
                        >
                          {product.images[0] ? (
                            <img
                              src={product.images[0]}
                              alt=""
                              className="h-11 w-11 shrink-0 rounded object-cover"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-beige/60 text-charcoal/40">
                              <Package className="h-4 w-4" aria-hidden="true" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-medium text-navy hover:text-gold">{product.name}</div>
                            <div className="truncate text-xs text-charcoal/50">/{product.slug}</div>
                          </div>
                        </button>
                      </Td>
                      <Td className="text-charcoal/70">{categoryName(product)}</Td>
                      <Td>
                        {product.startingPrice != null ? (
                          formatPKR(product.startingPrice)
                        ) : (
                          <span className="text-charcoal/40">No variants</span>
                        )}
                      </Td>
                      <Td>
                        <StatusPill tone={product.isActive ? 'success' : 'neutral'}>
                          {product.isActive ? 'Active' : 'Hidden'}
                        </StatusPill>
                      </Td>
                      <Td>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/products/${product.id}`)}
                            aria-label={`Edit ${product.name}`}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(product)}
                            aria-label={`Delete ${product.name}`}
                            className="text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </div>
            {data ? (
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                totalItems={data.totalItems}
                pageSize={data.pageSize}
                onPageChange={setPage}
              />
            ) : null}
          </>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete product"
        message={
          <>
            Delete <strong>{deleteTarget?.name}</strong>? This also removes its variants and cannot
            be undone.
          </>
        }
        confirmLabel="Delete"
        danger
        loading={deleteProduct.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

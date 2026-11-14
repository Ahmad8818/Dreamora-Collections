import { useEffect, useState, type FormEvent } from 'react';
import { Search, X } from 'lucide-react';
import { PRODUCT_SORT_OPTIONS, type ProductSort } from '@dreamora/shared';

import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Button } from '../common/Button';

/**
 * Shop filter bar. Presentational + local input state only — the Shop page owns
 * the canonical filter state in the URL search params (mapped to
 * `publicProductQuerySchema`). Search + price apply on submit; sort applies
 * immediately. Category is driven by the route path, not this bar.
 */

const SORT_LABELS: Record<ProductSort, string> = {
  newest: 'Newest',
  price_asc: 'Price: Low to High',
  price_desc: 'Price: High to Low',
  name_asc: 'Name: A–Z',
  name_desc: 'Name: Z–A',
};

export interface ProductFilterValues {
  search: string;
  minPrice: string;
  maxPrice: string;
  sort: ProductSort;
}

export function ProductFilters({
  values,
  onApply,
  onSortChange,
  onClear,
}: {
  values: ProductFilterValues;
  onApply: (next: { search: string; minPrice: string; maxPrice: string }) => void;
  onSortChange: (sort: ProductSort) => void;
  onClear: () => void;
}) {
  const [search, setSearch] = useState(values.search);
  const [minPrice, setMinPrice] = useState(values.minPrice);
  const [maxPrice, setMaxPrice] = useState(values.maxPrice);

  // Re-seed local inputs when the canonical (URL) values change externally
  // (category navigation, Clear, back/forward).
  useEffect(() => {
    setSearch(values.search);
    setMinPrice(values.minPrice);
    setMaxPrice(values.maxPrice);
  }, [values.search, values.minPrice, values.maxPrice]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onApply({ search: search.trim(), minPrice: minPrice.trim(), maxPrice: maxPrice.trim() });
  };

  const hasActiveFilters =
    values.search !== '' || values.minPrice !== '' || values.maxPrice !== '';

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-3 rounded-xl border border-beige bg-white p-4 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <div className="flex-1 sm:min-w-48">
        <label className="mb-1 block text-xs font-medium text-charcoal/60">Search</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products…"
            className="pl-9"
          />
        </div>
      </div>

      <div className="w-24">
        <label className="mb-1 block text-xs font-medium text-charcoal/60">Min (Rs.)</label>
        <Input
          type="number"
          min={0}
          inputMode="numeric"
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value)}
          placeholder="0"
        />
      </div>
      <div className="w-24">
        <label className="mb-1 block text-xs font-medium text-charcoal/60">Max (Rs.)</label>
        <Input
          type="number"
          min={0}
          inputMode="numeric"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          placeholder="—"
        />
      </div>

      <div className="sm:w-52">
        <label className="mb-1 block text-xs font-medium text-charcoal/60">Sort by</label>
        <Select
          value={values.sort}
          onChange={(e) => onSortChange(e.target.value as ProductSort)}
        >
          {PRODUCT_SORT_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {SORT_LABELS[opt]}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex gap-2">
        <Button type="submit" variant="primary">
          Apply
        </Button>
        {hasActiveFilters && (
          <Button type="button" variant="ghost" onClick={onClear}>
            <X className="mr-1 h-4 w-4" /> Clear
          </Button>
        )}
      </div>
    </form>
  );
}

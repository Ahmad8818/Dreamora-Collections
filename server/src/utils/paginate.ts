import type { Model, FilterQuery } from 'mongoose';
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '@dreamora/shared';
import type { PaginatedResult } from '@dreamora/shared';

interface PaginateOptions {
  page?: number | string;
  pageSize?: number | string;
  sort?: Record<string, 1 | -1>;
}

/**
 * Shared pagination helper — every list endpoint (products, orders,
 * customers, reviews...) calls this instead of re-implementing
 * skip/limit/count math per controller. Clamps pageSize to MAX_PAGE_SIZE
 * so a client can never force an unbounded full-collection fetch
 * (CLAUDE.md §60 performance rule).
 *
 * `TResult` (the lean shape returned to the caller) is kept separate from
 * `TDoc` (mongoose's model document type) because a model's inferred
 * document type is the *hydrated* document, while `.lean()` yields plain
 * objects — forcing the two to be identical fights mongoose's own generics
 * for no benefit. Callers pass the model and annotate the result type, e.g.
 * `paginate<ProductDoc>(Product, filter, opts)`.
 */
export async function paginate<TResult, TDoc = TResult>(
  model: Model<TDoc>,
  filter: FilterQuery<TDoc>,
  options: PaginateOptions = {},
): Promise<PaginatedResult<TResult>> {
  const page = Math.max(Number(options.page) || DEFAULT_PAGE, 1);
  const pageSize = Math.min(
    Math.max(Number(options.pageSize) || DEFAULT_PAGE_SIZE, 1),
    MAX_PAGE_SIZE,
  );

  const [items, totalItems] = await Promise.all([
    model
      .find(filter)
      .sort(options.sort ?? { createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean() as unknown as Promise<T[]>,
    model.countDocuments(filter),
  ]);

  return {
    items,
    page,
    pageSize,
    totalItems,
    totalPages: Math.max(Math.ceil(totalItems / pageSize), 1),
  };
}

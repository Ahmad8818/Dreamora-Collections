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
 * `T` should be the model's *raw* document type (mongoose infers a model's
 * type param from its schema, so `Model<RawDocType>` is what the model
 * actually is). `.lean()` returns plain objects of that shape, which is why
 * the result is annotated `PaginatedResult<T>`.
 */
export async function paginate<T>(
  model: Model<T>,
  filter: FilterQuery<T>,
  options: PaginateOptions = {},
): Promise<PaginatedResult<T>> {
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

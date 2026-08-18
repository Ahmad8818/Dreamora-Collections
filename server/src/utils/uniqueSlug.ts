import type { Model, FilterQuery } from 'mongoose';

/**
 * Produce a slug that is unique within `model`'s collection by appending
 * `-2`, `-3`, … to the base until no collision remains. Used by the
 * category and product services so slugs are always URL-unique without the
 * caller re-implementing the loop (CLAUDE.md §19 clean URLs / SEO).
 *
 * `excludeId` lets an update keep its own current slug without colliding
 * with itself.
 */
export async function generateUniqueSlug<T>(
  model: Model<T>,
  base: string,
  excludeId?: string,
): Promise<string> {
  const safeBase = base || 'item';
  let candidate = safeBase;
  let suffix = 2;

  // Sequential by necessity — each candidate depends on the previous check.
  for (;;) {
    const filter: Record<string, unknown> = { slug: candidate };
    if (excludeId) filter._id = { $ne: excludeId };

    // eslint-disable-next-line no-await-in-loop
    const exists = await model.exists(filter as FilterQuery<T>);
    if (!exists) return candidate;

    candidate = `${safeBase}-${suffix}`;
    suffix += 1;
  }
}

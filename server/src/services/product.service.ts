import type { FilterQuery } from 'mongoose';
import { slugify, DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from '@dreamora/shared';
import type {
  CreateProductInput,
  UpdateProductInput,
  PublicProductQuery,
  AdminProductQuery,
  ProductSort,
  PaginatedResult,
} from '@dreamora/shared';
import { Product, type ProductAttrs } from '../models/Product.model.js';
import { ProductVariant } from '../models/ProductVariant.model.js';
import { Category } from '../models/Category.model.js';
import { ApiError } from '../utils/ApiError.js';
import { paginate } from '../utils/paginate.js';
import { generateUniqueSlug } from '../utils/uniqueSlug.js';

/**
 * Product business logic (CLAUDE.md §12). A Product carries display/marketing
 * info and its admin-defined `variantGroups`; the actual sellable
 * price/stock/SKU live on ProductVariant. `startingPrice` is a denormalized
 * cache of the lowest ACTIVE variant price, recomputed here whenever
 * variants change (see recomputeProductStartingPrice, called by the variant
 * service) so listing pages never have to join every variant.
 *
 * All money/stock is server-authoritative; nothing here trusts a
 * client-submitted price (CLAUDE.md §9).
 */

const OBJECT_ID_RE = /^[a-fA-F0-9]{24}$/;

/** Escape user input before it goes into a RegExp — prevents regex injection/DoS. */
function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SORT_MAP: Record<ProductSort, Record<string, 1 | -1>> = {
  newest: { createdAt: -1 },
  price_asc: { startingPrice: 1 },
  price_desc: { startingPrice: -1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 },
};

/** Resolve a category param that may be either an ObjectId or a slug. */
async function resolveCategoryId(categoryParam: string): Promise<string | null> {
  if (OBJECT_ID_RE.test(categoryParam)) return categoryParam;
  const category = await Category.findOne({ slug: categoryParam }).select('_id').lean();
  return category ? String(category._id) : null;
}

function emptyResult<T>(query: {
  page?: number;
  pageSize?: number;
}): PaginatedResult<T> {
  const page = query.page ?? DEFAULT_PAGE;
  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  return { items: [], page, pageSize, totalItems: 0, totalPages: 1 };
}

// ── Public reads ────────────────────────────────────────────────────────

export async function listPublicProducts(query: PublicProductQuery) {
  const filter: FilterQuery<ProductAttrs> = { isActive: true };

  if (query.category) {
    const categoryId = await resolveCategoryId(query.category);
    if (!categoryId) return emptyResult(query); // unknown category → no products
    filter.category = categoryId;
  }

  if (query.minPrice != null || query.maxPrice != null) {
    const price: Record<string, number> = {};
    if (query.minPrice != null) price.$gte = query.minPrice;
    if (query.maxPrice != null) price.$lte = query.maxPrice;
    filter.startingPrice = price;
  }

  if (query.search) {
    const rx = new RegExp(escapeRegExp(query.search), 'i');
    filter.$or = [{ name: rx }, { tags: rx }];
  }

  return paginate<ProductAttrs>(Product, filter, {
    page: query.page,
    pageSize: query.pageSize,
    sort: SORT_MAP[query.sort ?? 'newest'],
  });
}

/** Public detail by slug, with active variants and populated category. */
export async function getPublicProductBySlug(slug: string) {
  const product = await Product.findOne({ slug, isActive: true })
    .populate('category', 'name slug')
    .lean();
  if (!product) throw ApiError.notFound('Product not found.');

  const variants = await ProductVariant.find({ product: product._id, isActive: true })
    .sort({ price: 1 })
    .lean();

  return { ...product, variants };
}

// ── Admin reads ───────────────────────────────────────────────────────

export async function listAdminProducts(query: AdminProductQuery) {
  const filter: FilterQuery<ProductAttrs> = {};

  if (query.category) {
    const categoryId = await resolveCategoryId(query.category);
    if (!categoryId) return emptyResult(query);
    filter.category = categoryId;
  }

  if (query.status === 'active') filter.isActive = true;
  else if (query.status === 'inactive') filter.isActive = false;

  if (query.search) {
    const rx = new RegExp(escapeRegExp(query.search), 'i');
    filter.$or = [{ name: rx }, { tags: rx }];
  }

  return paginate<ProductAttrs>(Product, filter, {
    page: query.page,
    pageSize: query.pageSize,
    sort: SORT_MAP[query.sort ?? 'newest'],
  });
}

/** Admin detail by id, with ALL variants (active or not) and populated category. */
export async function getAdminProductById(id: string) {
  const product = await Product.findById(id).populate('category', 'name slug').lean();
  if (!product) throw ApiError.notFound('Product not found.');

  const variants = await ProductVariant.find({ product: id }).sort({ createdAt: 1 }).lean();
  return { ...product, variants };
}

// ── Admin writes ──────────────────────────────────────────────────────

export async function createProduct(input: CreateProductInput) {
  const category = await Category.findById(input.category).select('_id').lean();
  if (!category) throw ApiError.badRequest('Selected category does not exist.');

  let slug: string;
  if (input.slug) {
    if (await Product.exists({ slug: input.slug })) {
      throw ApiError.conflict('That product slug is already in use.');
    }
    slug = input.slug;
  } else {
    slug = await generateUniqueSlug(Product, slugify(input.name));
  }

  const product = await Product.create({
    name: input.name.trim(),
    slug,
    category: input.category,
    shortDescription: input.shortDescription?.trim(),
    description: input.description?.trim(),
    fabric: input.fabric?.trim(),
    whatsIncluded: input.whatsIncluded ?? [],
    careInstructions: input.careInstructions?.trim(),
    images: input.images ?? [],
    tags: input.tags ?? [],
    variantGroups: input.variantGroups ?? [],
    startingPrice: null, // no variants yet — set when the first variant is added
    isActive: input.isActive ?? true,
    seo: input.seo,
  });

  return product.toJSON();
}

export async function updateProduct(id: string, input: UpdateProductInput) {
  const product = await Product.findById(id);
  if (!product) throw ApiError.notFound('Product not found.');

  if (input.category && input.category !== String(product.category)) {
    const category = await Category.findById(input.category).select('_id').lean();
    if (!category) throw ApiError.badRequest('Selected category does not exist.');
    product.category = input.category as unknown as typeof product.category;
  }

  if (input.slug && input.slug !== product.slug) {
    if (await Product.exists({ slug: input.slug, _id: { $ne: id } })) {
      throw ApiError.conflict('That product slug is already in use.');
    }
    product.slug = input.slug;
  }

  if (input.name !== undefined) product.name = input.name.trim();
  if (input.shortDescription !== undefined) product.shortDescription = input.shortDescription?.trim();
  if (input.description !== undefined) product.description = input.description?.trim();
  if (input.fabric !== undefined) product.fabric = input.fabric?.trim();
  if (input.whatsIncluded !== undefined) product.whatsIncluded = input.whatsIncluded;
  if (input.careInstructions !== undefined) product.careInstructions = input.careInstructions?.trim();
  if (input.images !== undefined) product.images = input.images;
  if (input.tags !== undefined) product.tags = input.tags;
  // Note: changing variantGroups does not retroactively re-validate existing
  // variants — new/edited variants are checked against the current groups at
  // write time (see variant.service.ts). Documented in DOCS/VARIANT_SYSTEM.md.
  if (input.variantGroups !== undefined) {
    product.variantGroups = input.variantGroups as unknown as typeof product.variantGroups;
  }
  if (input.isActive !== undefined) product.isActive = input.isActive;
  if (input.seo !== undefined) product.seo = input.seo;

  await product.save();
  return product.toJSON();
}

/**
 * Hard-deletes a product and cascades to its variants. Historical orders are
 * unaffected because they store line-item snapshots, not live references
 * (CLAUDE.md §7). To simply hide a product from the storefront, set
 * `isActive: false` instead of deleting.
 */
export async function deleteProduct(id: string) {
  const product = await Product.findById(id);
  if (!product) throw ApiError.notFound('Product not found.');

  await ProductVariant.deleteMany({ product: id });
  await product.deleteOne();
}

/**
 * Recompute and persist `startingPrice` = lowest ACTIVE variant price (or
 * null if there is no active variant). Called by the variant service after
 * every variant create/update/delete so the cache never goes stale.
 */
export async function recomputeProductStartingPrice(productId: string): Promise<void> {
  const cheapest = await ProductVariant.findOne({ product: productId, isActive: true })
    .sort({ price: 1 })
    .select('price')
    .lean();

  await Product.findByIdAndUpdate(productId, {
    startingPrice: cheapest ? cheapest.price : null,
  });
}

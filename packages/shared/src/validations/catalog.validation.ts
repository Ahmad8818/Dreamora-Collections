import { z } from 'zod';

/**
 * Shared catalog validation (Category, Product, ProductVariant + public
 * query params). Per CLAUDE.md §21 these are the SINGLE source of truth:
 * the server uses them via middleware/validate.ts as the authoritative
 * check on every write, and the admin app reuses them for form-level UX
 * validation so the two never drift.
 *
 * Server-only rules that need the database (slug/SKU uniqueness, variant
 * attributes matching the product's declared groups, startingPrice
 * recompute) are layered on top in the server's catalog services — this
 * file only encodes *format/shape* rules.
 */

// ── Primitives ──────────────────────────────────────────────────────────

/** A 24-char hex Mongo ObjectId as a string. */
export const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid id');

/** A URL-safe slug: lowercase letters, digits and single dashes. */
export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug may only contain lowercase letters, numbers and dashes');

/**
 * Image URLs are always Cloudinary `secure_url`s produced by our own
 * upload endpoint, so we require https. No binary data is ever accepted
 * here (CLAUDE.md §48 — Cloudinary only, URL persisted).
 */
export const imageUrlSchema = z
  .string()
  .trim()
  .url('Must be a valid URL')
  .startsWith('https://', 'Image URL must be served over https');

const skuSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(3, 'SKU is too short')
  .max(50, 'SKU is too long')
  .regex(/^[A-Z0-9][A-Z0-9-]*[A-Z0-9]$/, 'SKU may only contain letters, numbers and dashes');

const seoSchema = z
  .object({
    title: z.string().trim().max(70).optional(),
    description: z.string().trim().max(180).optional(),
  })
  .optional();

const productSeoSchema = z
  .object({
    title: z.string().trim().max(70).optional(),
    description: z.string().trim().max(180).optional(),
    ogImage: imageUrlSchema.optional(),
  })
  .optional();

// ── Category ────────────────────────────────────────────────────────────

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is too short').max(80),
  /** Optional explicit slug; if omitted the server derives it from `name`. */
  slug: slugSchema.optional(),
  description: z.string().trim().max(1000).optional(),
  image: imageUrlSchema.optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
  seo: seoSchema,
});
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

/** All fields optional — a PATCH updates only what it sends. */
export const updateCategorySchema = createCategorySchema.partial();
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export const reorderCategoriesSchema = z.object({
  items: z
    .array(z.object({ id: objectIdSchema, sortOrder: z.number().int() }))
    .min(1, 'Provide at least one category to reorder'),
});
export type ReorderCategoriesInput = z.infer<typeof reorderCategoriesSchema>;

// ── Product ─────────────────────────────────────────────────────────────

/**
 * A variant group: `name` plus its allowed `values`. Values within a group
 * must be unique. Group uniqueness across a product is enforced on the
 * whole array below.
 */
const variantGroupSchema = z
  .object({
    name: z.string().trim().min(1, 'Group name is required').max(60),
    values: z
      .array(z.string().trim().min(1).max(80))
      .min(1, 'A variant group needs at least one value')
      .max(50, 'Too many values in one group'),
  })
  .refine(
    (g) => new Set(g.values.map((v) => v.toLowerCase())).size === g.values.length,
    { message: 'Variant group values must be unique', path: ['values'] },
  );

const variantGroupsSchema = z
  .array(variantGroupSchema)
  .max(6, 'A product can define at most 6 variant groups')
  .refine(
    (groups) => new Set(groups.map((g) => g.name.toLowerCase())).size === groups.length,
    { message: 'Variant group names must be unique' },
  );

export const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Product name is too short').max(160),
  slug: slugSchema.optional(),
  category: objectIdSchema,
  shortDescription: z.string().trim().max(300).optional(),
  description: z.string().trim().max(5000).optional(),
  fabric: z.string().trim().max(120).optional(),
  whatsIncluded: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
  careInstructions: z.string().trim().max(1000).optional(),
  images: z.array(imageUrlSchema).max(12, 'Too many images').optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(30).optional(),
  variantGroups: variantGroupsSchema.optional(),
  isActive: z.boolean().optional(),
  seo: productSeoSchema,
});
export type CreateProductInput = z.infer<typeof createProductSchema>;

/** `category` may be changed on update but not cleared, so keep it optional-but-valid. */
export const updateProductSchema = createProductSchema.partial();
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

// ── ProductVariant ──────────────────────────────────────────────────────

const variantAttributeSchema = z.object({
  group: z.string().trim().min(1).max(60),
  value: z.string().trim().min(1).max(80),
});

/**
 * compareAtPrice (the struck-through "was" price) must be strictly greater
 * than the live price when present — a smaller compare-at would render a
 * negative discount.
 */
const compareAtRefinement = (
  data: { price?: number; compareAtPrice?: number | null },
): boolean =>
  data.compareAtPrice == null ||
  data.price == null ||
  data.compareAtPrice > data.price;

export const createVariantSchema = z
  .object({
    product: objectIdSchema,
    /** Optional; the server auto-generates a unique SKU when omitted. */
    sku: skuSchema.optional(),
    attributes: z
      .array(variantAttributeSchema)
      .min(1, 'A variant must have at least one attribute'),
    price: z.number().positive('Price must be greater than 0'),
    compareAtPrice: z.number().min(0).nullable().optional(),
    stock: z.number().int().min(0).optional(),
    lowStockThreshold: z.number().int().min(0).optional(),
    weightKg: z.number().min(0, 'Weight cannot be negative'),
    images: z.array(imageUrlSchema).max(8).optional(),
    isActive: z.boolean().optional(),
  })
  .refine(compareAtRefinement, {
    message: 'Compare-at price must be greater than the price',
    path: ['compareAtPrice'],
  });
export type CreateVariantInput = z.infer<typeof createVariantSchema>;

/** Update never moves a variant to another product, so `product` is omitted. */
export const updateVariantSchema = z
  .object({
    sku: skuSchema.optional(),
    attributes: z.array(variantAttributeSchema).min(1).optional(),
    price: z.number().positive().optional(),
    compareAtPrice: z.number().min(0).nullable().optional(),
    stock: z.number().int().min(0).optional(),
    lowStockThreshold: z.number().int().min(0).optional(),
    weightKg: z.number().min(0).optional(),
    images: z.array(imageUrlSchema).max(8).optional(),
    isActive: z.boolean().optional(),
  })
  .refine(compareAtRefinement, {
    message: 'Compare-at price must be greater than the price',
    path: ['compareAtPrice'],
  });
export type UpdateVariantInput = z.infer<typeof updateVariantSchema>;

// ── Query params ─────────────────────────────────────────────────────────

export const PRODUCT_SORT_OPTIONS = [
  'newest',
  'price_asc',
  'price_desc',
  'name_asc',
  'name_desc',
] as const;
export type ProductSort = (typeof PRODUCT_SORT_OPTIONS)[number];

/** Public shop/category listing query — all client-supplied, all optional. */
export const publicProductQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
  /** Category slug OR id. */
  category: z.string().trim().min(1).optional(),
  search: z.string().trim().min(1).max(120).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  sort: z.enum(PRODUCT_SORT_OPTIONS).optional(),
});
export type PublicProductQuery = z.infer<typeof publicProductQuerySchema>;

/** Admin product listing — can also filter by active/inactive status. */
export const adminProductQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
  category: z.string().trim().min(1).optional(),
  search: z.string().trim().min(1).max(120).optional(),
  sort: z.enum(PRODUCT_SORT_OPTIONS).optional(),
  status: z.enum(['all', 'active', 'inactive']).optional(),
});
export type AdminProductQuery = z.infer<typeof adminProductQuerySchema>;

/** Admin variant listing is always scoped to one product. */
export const variantListQuerySchema = z.object({
  productId: objectIdSchema,
});
export type VariantListQuery = z.infer<typeof variantListQuerySchema>;

// ── Route params ─────────────────────────────────────────────────────────

export const idParamSchema = z.object({ id: objectIdSchema });
export const slugParamSchema = z.object({ slug: slugSchema });

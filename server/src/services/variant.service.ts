import { slugify } from '@dreamora/shared';
import type { CreateVariantInput, UpdateVariantInput } from '@dreamora/shared';
import { ProductVariant } from '../models/ProductVariant.model.js';
import { Product } from '../models/Product.model.js';
import { ApiError } from '../utils/ApiError.js';
import { recomputeProductStartingPrice } from './product.service.js';

/**
 * ProductVariant business logic (CLAUDE.md §12, DOCS/VARIANT_SYSTEM.md).
 * A variant is the actual sellable unit. The rules enforced here are the
 * heart of the dynamic variant system:
 *
 *  1. A variant's `attributes` must correspond exactly to the owning
 *     product's admin-defined `variantGroups` — one value per declared
 *     group, and every value must be one the group allows. The frontend
 *     can never invent a combination the product didn't declare (§12).
 *  2. No two variants of the same product may share the same attribute
 *     combination.
 *  3. Every variant has a unique SKU (auto-generated if not supplied).
 *  4. After any create/update/delete, the product's cached `startingPrice`
 *     is recomputed from the lowest active variant price.
 */

interface GroupLike {
  name: string;
  values: string[];
}
interface AttrLike {
  group: string;
  value: string;
}

/**
 * Validate the submitted attributes against the product's declared variant
 * groups and return them NORMALIZED to the product's canonical group-name
 * and value casing (so "king" is stored as the declared "King" and
 * duplicate detection is reliable). Throws a 400 on any mismatch.
 */
function validateAndNormalizeAttributes(groups: GroupLike[], attributes: AttrLike[]): AttrLike[] {
  if (!groups || groups.length === 0) {
    throw ApiError.badRequest(
      'Define at least one variant group on the product before adding variants.',
    );
  }

  const groupByName = new Map(groups.map((g) => [g.name.toLowerCase(), g]));

  if (attributes.length !== groups.length) {
    throw ApiError.badRequest(
      `This product expects exactly ${groups.length} attribute(s), one per group: ${groups
        .map((g) => g.name)
        .join(', ')}.`,
    );
  }

  const seen = new Set<string>();
  return attributes.map((attr) => {
    const key = attr.group.toLowerCase();
    const group = groupByName.get(key);
    if (!group) {
      throw ApiError.badRequest(`"${attr.group}" is not a variant group on this product.`);
    }
    if (seen.has(key)) {
      throw ApiError.badRequest(`Duplicate value provided for group "${group.name}".`);
    }
    seen.add(key);

    const canonicalValue = group.values.find(
      (v) => v.toLowerCase() === attr.value.toLowerCase(),
    );
    if (!canonicalValue) {
      throw ApiError.badRequest(
        `"${attr.value}" is not an allowed value for "${group.name}". Allowed: ${group.values.join(', ')}.`,
      );
    }

    return { group: group.name, value: canonicalValue };
  });
}

/** Stable key for an attribute combination, order-independent. */
function combinationKey(attrs: AttrLike[]): string {
  return attrs
    .map((a) => `${a.group.toLowerCase()}=${a.value.toLowerCase()}`)
    .sort()
    .join('|');
}

/** Guard against two variants of the same product sharing a combination. */
async function assertUniqueCombination(
  productId: string,
  normalized: AttrLike[],
  excludeId?: string,
): Promise<void> {
  const existing = await ProductVariant.find({ product: productId })
    .select('attributes')
    .lean();

  const key = combinationKey(normalized);
  for (const variant of existing) {
    if (excludeId && String(variant._id) === excludeId) continue;
    if (combinationKey(variant.attributes as AttrLike[]) === key) {
      throw ApiError.conflict(
        'A variant with this exact combination of options already exists for this product.',
      );
    }
  }
}

/** Build a readable, unique SKU from the product name + attribute values. */
async function generateSku(productName: string, normalized: AttrLike[]): Promise<string> {
  const base =
    [slugify(productName), ...normalized.map((a) => slugify(a.value))]
      .filter(Boolean)
      .join('-')
      .toUpperCase() || 'SKU';

  let candidate = base;
  let suffix = 2;
  // Sequential by necessity — each candidate depends on the previous check.
  // eslint-disable-next-line no-await-in-loop
  while (await ProductVariant.exists({ sku: candidate })) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

/** compareAtPrice invariant re-checked on the MERGED state (partial updates
 * may change only one side of the pair). */
function assertPriceInvariant(price: number, compareAtPrice: number | null | undefined): void {
  if (compareAtPrice != null && compareAtPrice <= price) {
    throw ApiError.badRequest('Compare-at price must be greater than the price.');
  }
}

// ── Reads ─────────────────────────────────────────────────────────────

export async function listVariantsByProduct(productId: string) {
  const productExists = await Product.exists({ _id: productId });
  if (!productExists) throw ApiError.notFound('Product not found.');
  return ProductVariant.find({ product: productId }).sort({ createdAt: 1 }).lean();
}

// ── Writes ────────────────────────────────────────────────────────────

export async function createVariant(input: CreateVariantInput) {
  const product = await Product.findById(input.product).select('name variantGroups').lean();
  if (!product) throw ApiError.badRequest('Product does not exist.');

  const normalized = validateAndNormalizeAttributes(
    product.variantGroups as GroupLike[],
    input.attributes,
  );
  await assertUniqueCombination(String(product._id), normalized);
  assertPriceInvariant(input.price, input.compareAtPrice);

  let sku: string;
  if (input.sku) {
    if (await ProductVariant.exists({ sku: input.sku })) {
      throw ApiError.conflict('That SKU is already in use.');
    }
    sku = input.sku;
  } else {
    sku = await generateSku(product.name, normalized);
  }

  const variant = await ProductVariant.create({
    product: input.product,
    sku,
    attributes: normalized,
    price: input.price,
    compareAtPrice: input.compareAtPrice ?? null,
    stock: input.stock ?? 0,
    lowStockThreshold: input.lowStockThreshold ?? 5,
    weightKg: input.weightKg,
    images: input.images ?? [],
    isActive: input.isActive ?? true,
  });

  await recomputeProductStartingPrice(String(product._id));
  return variant.toJSON();
}

export async function updateVariant(id: string, input: UpdateVariantInput) {
  const variant = await ProductVariant.findById(id);
  if (!variant) throw ApiError.notFound('Variant not found.');

  const productId = String(variant.product);

  if (input.attributes) {
    const product = await Product.findById(productId).select('variantGroups').lean();
    if (!product) throw ApiError.badRequest('The owning product no longer exists.');
    const normalized = validateAndNormalizeAttributes(
      product.variantGroups as GroupLike[],
      input.attributes,
    );
    await assertUniqueCombination(productId, normalized, id);
    variant.attributes = normalized as unknown as typeof variant.attributes;
  }

  if (input.sku && input.sku !== variant.sku) {
    if (await ProductVariant.exists({ sku: input.sku, _id: { $ne: id } })) {
      throw ApiError.conflict('That SKU is already in use.');
    }
    variant.sku = input.sku;
  }

  if (input.price !== undefined) variant.price = input.price;
  if (input.compareAtPrice !== undefined) variant.compareAtPrice = input.compareAtPrice;
  if (input.stock !== undefined) variant.stock = input.stock;
  if (input.lowStockThreshold !== undefined) variant.lowStockThreshold = input.lowStockThreshold;
  if (input.weightKg !== undefined) variant.weightKg = input.weightKg;
  if (input.images !== undefined) variant.images = input.images;
  if (input.isActive !== undefined) variant.isActive = input.isActive;

  // Re-check the cross-field invariant on the merged final values.
  assertPriceInvariant(variant.price, variant.compareAtPrice);

  await variant.save();
  await recomputeProductStartingPrice(productId);
  return variant.toJSON();
}

export async function deleteVariant(id: string) {
  const variant = await ProductVariant.findById(id);
  if (!variant) throw ApiError.notFound('Variant not found.');

  const productId = String(variant.product);
  await variant.deleteOne();
  await recomputeProductStartingPrice(productId);
}

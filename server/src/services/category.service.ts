import { slugify } from '@dreamora/shared';
import type { CreateCategoryInput, UpdateCategoryInput } from '@dreamora/shared';
import { Category } from '../models/Category.model.js';
import { Product } from '../models/Product.model.js';
import { ApiError } from '../utils/ApiError.js';
import { generateUniqueSlug } from '../utils/uniqueSlug.js';

/**
 * Category business logic. Categories are fully admin-managed and never
 * hardcoded in the frontend (CLAUDE.md §9). Public reads only ever see
 * active categories; the admin sees all. Sorted by admin-defined
 * `sortOrder`, then name, so the storefront navigation order is
 * controllable.
 */

const CATEGORY_SORT = { sortOrder: 1, name: 1 } as const;

/** Public: active categories only, in display order. */
export async function listPublicCategories() {
  return Category.find({ isActive: true }).sort(CATEGORY_SORT).lean();
}

/** Admin: every category regardless of active state. */
export async function listAdminCategories() {
  return Category.find({}).sort(CATEGORY_SORT).lean();
}

/** Public detail by slug — 404 unless it exists and is active. */
export async function getPublicCategoryBySlug(slug: string) {
  const category = await Category.findOne({ slug, isActive: true }).lean();
  if (!category) throw ApiError.notFound('Category not found.');
  return category;
}

/** Admin detail by id. */
export async function getCategoryById(id: string) {
  const category = await Category.findById(id).lean();
  if (!category) throw ApiError.notFound('Category not found.');
  return category;
}

export async function createCategory(input: CreateCategoryInput) {
  // Explicit slug from admin must be unique as-is; a derived slug is made
  // unique automatically so a duplicate name never hard-fails.
  let slug: string;
  if (input.slug) {
    if (await Category.exists({ slug: input.slug })) {
      throw ApiError.conflict('That category slug is already in use.');
    }
    slug = input.slug;
  } else {
    slug = await generateUniqueSlug(Category, slugify(input.name));
  }

  const category = await Category.create({
    name: input.name.trim(),
    slug,
    description: input.description?.trim(),
    image: input.image,
    isActive: input.isActive ?? true,
    sortOrder: input.sortOrder ?? 0,
    seo: input.seo,
  });

  return category.toJSON();
}

export async function updateCategory(id: string, input: UpdateCategoryInput) {
  const category = await Category.findById(id);
  if (!category) throw ApiError.notFound('Category not found.');

  // Slug only changes when the admin explicitly provides one — silently
  // re-slugging on a name edit would break existing URLs and SEO.
  if (input.slug && input.slug !== category.slug) {
    if (await Category.exists({ slug: input.slug, _id: { $ne: id } })) {
      throw ApiError.conflict('That category slug is already in use.');
    }
    category.slug = input.slug;
  }

  if (input.name !== undefined) category.name = input.name.trim();
  if (input.description !== undefined) category.description = input.description?.trim();
  if (input.image !== undefined) category.image = input.image;
  if (input.isActive !== undefined) category.isActive = input.isActive;
  if (input.sortOrder !== undefined) category.sortOrder = input.sortOrder;
  if (input.seo !== undefined) category.seo = input.seo;

  await category.save();
  return category.toJSON();
}

/**
 * Deleting a category that still has products would orphan them (their
 * `category` ref would dangle), so we block it and tell the admin to move
 * or remove those products first.
 */
export async function deleteCategory(id: string) {
  const category = await Category.findById(id);
  if (!category) throw ApiError.notFound('Category not found.');

  const productCount = await Product.countDocuments({ category: id });
  if (productCount > 0) {
    throw ApiError.conflict(
      `Cannot delete this category — ${productCount} product(s) are still assigned to it. Reassign or delete them first.`,
    );
  }

  await category.deleteOne();
}

/** Bulk-set display order from an admin drag-and-drop reorder. */
export async function reorderCategories(items: Array<{ id: string; sortOrder: number }>) {
  await Category.bulkWrite(
    items.map((item) => ({
      updateOne: {
        filter: { _id: item.id },
        update: { $set: { sortOrder: item.sortOrder } },
      },
    })),
  );
  return listAdminCategories();
}

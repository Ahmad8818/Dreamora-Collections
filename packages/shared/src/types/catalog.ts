/**
 * Catalog domain types shared across server, admin, and client. These
 * mirror the shape the API returns (post-`toJSON`: `id` string, no `_id`,
 * ISO date strings), NOT the raw Mongoose document. See CLAUDE.md §5/§12
 * and DOCS/PRODUCT_SYSTEM.md / DOCS/VARIANT_SYSTEM.md.
 */

export interface Seo {
  title?: string;
  description?: string;
  ogImage?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  isActive: boolean;
  sortOrder: number;
  seo?: Seo;
  createdAt: string;
  updatedAt: string;
}

/**
 * An admin-defined variant group on a product (e.g. name "Size", values
 * ["Single","Queen","King"]). Products are never hardcoded to Size/Color —
 * the admin declares whichever groups a product needs (CLAUDE.md §12).
 */
export interface VariantGroup {
  name: string;
  values: string[];
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  /** ObjectId string, or a populated Category on detail endpoints. */
  category: string | Category;
  shortDescription?: string;
  description?: string;
  fabric?: string;
  whatsIncluded: string[];
  careInstructions?: string;
  images: string[];
  tags: string[];
  variantGroups: VariantGroup[];
  /** Lowest active-variant price, denormalized cache; null if no active variant. */
  startingPrice: number | null;
  isActive: boolean;
  seo?: Seo;
  createdAt: string;
  updatedAt: string;
}

/** One {group, value} pair on a sellable variant, e.g. {group:"Size", value:"King"}. */
export interface VariantAttribute {
  group: string;
  value: string;
}

export interface ProductVariant {
  id: string;
  /** ObjectId string of the owning product. */
  product: string;
  sku: string;
  attributes: VariantAttribute[];
  price: number;
  compareAtPrice: number | null;
  stock: number;
  lowStockThreshold: number;
  weightKg: number;
  images: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Product detail response: the product plus its sellable variants. */
export interface ProductWithVariants extends Product {
  variants: ProductVariant[];
}

# PRODUCT SYSTEM

Category and Product models, required fields, slug/SEO rules, image handling,
active/visibility rules, and the `startingPrice` cache. Implemented in Phase 4
(backend). The admin UI that drives these endpoints is Phase 5; the storefront
that reads them is Phase 8.

Related: `DOCS/VARIANT_SYSTEM.md` (sellable variants), `DOCS/INVENTORY.md`
(stock), `DOCS/DATABASE.md` (raw schema/index reference), `DOCS/API_DOCUMENTATION.md`
(endpoints). Code: `server/src/models/Category.model.ts`,
`server/src/models/Product.model.ts`, `server/src/services/category.service.ts`,
`server/src/services/product.service.ts`.

---

## 1. Category

Categories are fully admin-managed and never hardcoded in the frontend
(CLAUDE.md §9). The admin can add/rename/reorder them at any time without a
code change.

| Field | Type | Rules |
|---|---|---|
| `name` | string | required, trimmed, 2–80 chars |
| `slug` | string | unique, lowercase; auto-derived from name if omitted, made unique automatically; an explicit slug must be unique as-is |
| `description` | string | optional |
| `image` | string | optional Cloudinary `secure_url` |
| `isActive` | boolean | default `true`; public reads only ever see active categories |
| `sortOrder` | number | default `0`; drives storefront display order |
| `seo.title` / `seo.description` | string | optional |

**Ordering:** every category list is sorted by `{ sortOrder: 1, name: 1 }` so
navigation order is admin-controllable. The admin can bulk-reorder via
`PATCH /api/admin/categories/reorder` (drag-and-drop → `[{ id, sortOrder }]`),
applied with a single `bulkWrite`.

**Deletion is guarded:** deleting a category that still has products assigned
is rejected with `409` (it would orphan those products, leaving a dangling
`category` ref). The admin must reassign or delete those products first. To
merely hide a category, set `isActive: false` instead.

**Slug on update:** the slug only changes when the admin explicitly provides a
new one — editing a category's *name* never silently re-slugs it, because that
would break existing URLs and SEO.

---

## 2. Product

A Product carries display/marketing information and its admin-defined
`variantGroups`. **A Product is never sold directly** — only through its
`ProductVariant` documents, which hold the actual price/stock/SKU. See
`DOCS/VARIANT_SYSTEM.md`.

| Field | Type | Rules |
|---|---|---|
| `name` | string | required, trimmed, 2–160 chars |
| `slug` | string | unique, lowercase; auto-derived + made unique, or explicit-and-unique |
| `category` | ObjectId → Category | required; validated to exist on create/update |
| `shortDescription` | string | optional (card/summary copy) |
| `description` | string | optional (full detail) |
| `fabric` | string | optional |
| `whatsIncluded` | string[] | optional (e.g. `["1 duvet cover","2 pillow cases"]`) |
| `careInstructions` | string | optional |
| `images` | string[] | Cloudinary `secure_url`s; default `[]` |
| `tags` | string[] | default `[]`; searchable |
| `variantGroups` | `[{ name, values[] }]` | admin-defined, **max 6 groups**; group names unique; values unique within a group |
| `startingPrice` | number \| null | **denormalized cache** — see §3; never client-set |
| `isActive` | boolean | default `true`; public reads only see active products |
| `seo.title` / `seo.description` / `seo.ogImage` | string | optional |

**Indexes:** `slug` unique; `{ category: 1, isActive: 1 }` for category
listings; a text index on `name`/`description`/`tags`.

**Category validity:** `createProduct` and `updateProduct` verify the target
category exists before saving (400 `Selected category does not exist.` if not).

**Deletion cascades:** deleting a product also deletes all its variants
(`ProductVariant.deleteMany({ product: id })`). Historical orders are
unaffected — orders store line-item **snapshots**, not live product references
(CLAUDE.md §7). To hide a product from the storefront without deleting, set
`isActive: false`.

---

## 3. `startingPrice` — the price cache

`startingPrice` is a denormalized copy of the **lowest active variant price**
for the product (or `null` when the product has no active variant). It exists
purely so shop/category listing pages can show a "from Rs X" price without
joining every variant of every product in a list.

- The variant documents remain the **source of truth**; `startingPrice` is
  derived, never authoritative.
- It is recomputed by `recomputeProductStartingPrice(productId)` (in
  `product.service.ts`) after **every** variant create, update, and delete, so
  the cache can't drift. Verified end-to-end: adding a cheaper variant lowers
  it, deleting the cheapest raises it, deleting the last one resets it to
  `null`.
- It is never accepted from the client on product create/update — a product is
  always created with `startingPrice: null` and the value is filled in only
  when variants exist.

---

## 4. Public vs. admin reads

| | Public (`/api/...`) | Admin (`/api/admin/...`) |
|---|---|---|
| Categories | active only, display-ordered | all (active + inactive) |
| Products (list) | active only; category/price/search/sort filters | all; `status` (active/inactive), category/search/sort filters |
| Product detail | by **slug**, active only, embeds **active** variants (sorted by price) + populated category | by **id**, embeds **all** variants (sorted by createdAt) + populated category |

Product list filters (public): `category` (accepts either a category **id or
slug**), `minPrice`/`maxPrice` (applied against `startingPrice`), `search`
(regex over `name`/`tags`, user input escaped against regex injection), `sort`
(`newest` | `price_asc` | `price_desc` | `name_asc` | `name_desc`), and
`page`/`pageSize` pagination. An unknown category resolves to an empty page
rather than an error.

---

## 5. SEO fields

Both Category and Product carry optional `seo.title` / `seo.description`
(Product additionally `seo.ogImage`) plus a clean, stable `slug`. These feed
the storefront's meta tags and the sitemap generated in Phase 14 (see
`DOCS/SEO.md`). The deliberate "don't auto-re-slug on rename" rule (§1, §2)
protects existing URLs.

---

## 6. Images

All product/category images are Cloudinary `secure_url`s. The admin uploads a
file to `POST /api/admin/uploads/image` (field `image`, `folder` one of
`products`/`categories`/…), gets back `{ url, publicId }`, and includes that
`url` in the subsequent create/update payload. No binary image data is ever
stored in MongoDB (CLAUDE.md §22). Upload flow detail lives in
`DOCS/API_DOCUMENTATION.md`.

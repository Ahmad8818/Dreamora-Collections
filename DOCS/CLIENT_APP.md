# CLIENT APP

Page-by-page map of the customer storefront (`client/`): what each page renders,
its UX flow, and which API endpoints it calls. The storefront has its **own**
visual language (editorial, generous whitespace, gold used sparingly) built on the
**same** brand tokens as admin from `@dreamora/shared` — React components are *not*
shared across the two apps (CLAUDE.md §5).

Built in **Phase 8** (shopping experience + storefront foundation). Login/register,
checkout, orders, account, and saved addresses are **Phase 9** — the `/checkout`
route is currently an honest placeholder, not a dead link.

---

## 1. Foundation & conventions

- **Stack:** React 18 + Vite (dev port 5173) + TypeScript + Tailwind + React Router
  v6 (data router) + TanStack Query v5 + Axios + Framer Motion + lucide-react + clsx.
- **API client:** one Axios instance (`lib/axios.ts`, `withCredentials: true`);
  typed envelope unwrappers in `lib/http.ts` (`apiGet<T>`/`apiPost<T>` return
  `res.data.data`); `lib/apiError.ts` `normalizeApiError` maps the server error
  envelope to a display message. All Phase-8 endpoints are **public** — there is no
  auth token / 401-refresh interceptor yet (that lands in Phase 9).
- **Query keys:** central factory in `lib/queryKeys.ts`
  (`categories`, `category(slug)`, `products(query)`, `product(slug)`,
  `shippingQuote(city)`). Lists use `keepPreviousData` so filter/paginate changes
  don't flash empty.
- **Providers** (`App.tsx`): `QueryClientProvider` → `ToastProvider` →
  `CartProvider` → the router.
- **Brand assets:** logo copied to `client/public/dreamora-logo.png` (used for
  favicon, OG image, Navbar/Footer wordmark). Fonts (Inter + Playfair Display)
  loaded in `index.html`. Storefront is public — OG/Twitter tags set, **no**
  `noindex`.
- **Server is the sole authority** on price/stock/shipping/totals. The client caches
  a display snapshot for instant render, but every money/stock decision on the Cart
  page comes from `POST /cart/validate`. Client values are display-only (CLAUDE.md
  §9/§13/§14).
- **No dummy data:** Home/Shop render only real categories/products from the API.
  There is no fabricated hero deal or fake product — the dynamic hero/announcement/
  deals backends are Phase 12, so the hero is static on-brand brand-promise content.

## 2. Component library (`client/src/components/common/`)

One definition each, imported everywhere (never re-implemented per page):
`Button`, `Container`, `Card`, `Price` (`formatPKR` + struck `compareAtPrice` +
computed discount %), `Badge` (Sale / Low stock / Sold out — from real data),
`QuantityStepper` (bounded by stock), `Input`, `Select`, `Skeleton`, `Spinner`,
`EmptyState`, `Pagination` (over `PaginatedResult`), `Drawer` (framer-motion
slide-in), `Logo`, and `Toast` (`ToastProvider` + `useToast`, no third-party lib).

## 3. Layout (`client/src/components/layout/`)

- **`Navbar`** — sticky; logo → `/`, category nav from `useCategories()`, a search
  box (submits → `/shop?search=`), a cart button with a live item-count badge that
  opens the mini-cart. Responsive: a hamburger menu under `md`.
- **`Footer`** — logo, brand blurb, category links, delivery-from note, WhatsApp
  contact, `© {year} Dreamora Collections. Pakistan.`
- **`FloatingCartButton`** — fixed; item-count badge; opens the mini-cart.
- **`WhatsAppButton`** — fixed; `href="https://wa.me/${VITE_WHATSAPP_NUMBER}"`.
  Rendered **only** when `VITE_WHATSAPP_NUMBER` is configured — never a hardcoded
  placeholder number.
- **`CartDrawer`** — framer-motion slide-in mini-cart (lines, cached subtotal,
  "View cart" / "Checkout").
- **`StoreShell`** — the router layout route: `Navbar` + `<Outlet/>` + `Footer` +
  `FloatingCartButton` + `WhatsAppButton` + `CartDrawer`.

## 4. Cart state (`client/src/features/cart/CartContext.tsx`)

Client-owned, `useReducer` + **localStorage** persistence (key `dreamora_cart`), for
guests and logged-in users alike — the cart never reserves stock (Phase 7 decision).
Each line stores `variantId`, `quantity`, and a display snapshot (`productSlug`,
`productName`, `image?`, `attributes[]`, `sku`, cached `unitPrice`) so the
badge/mini-cart render with no round-trip. Actions: `addItem`, `setQty`,
`removeItem`, `clear`; selectors `items`, `itemCount`, cached `subtotal`
(display-only). Server truth is reconciled only on the Cart page.

## 5. Hooks (`client/src/hooks/`)

`useCategories()`, `useProducts(query)`, `useProduct(slug)`, `useShippingQuote(city?)`
(all `useQuery`), and `useValidateCart()` (`useMutation` → `POST /cart/validate`).

---

## 6. Pages & routing (`client/src/routes/AppRouter.tsx`)

`StoreShell` is the layout route (with `errorElement`); pages are children.

### `/` → Home (`pages/Home.tsx`)
- **Renders:** static on-brand hero (brand promise + "Shop the Collection" CTA — no
  fake deal), a "Shop by Category" grid, a featured/newest products grid, and a
  brand-values strip.
- **API:** `GET /api/categories`, `GET /api/products?sort=newest&pageSize=8`.
- Degrades gracefully with no product images (placeholder icon).

### `/shop` and `/shop/:categorySlug` → Shop (`pages/Shop.tsx`)
- **Renders:** a header (category name or "All Products" + live product count), a
  filter bar (`ProductFilters`: search, min/max price, sort, Apply/Clear), a
  `ProductGrid` of `ProductCard`s, `Pagination`, loading `Skeleton`s, and an
  `EmptyState` ("No products match your filters") when nothing matches.
- **Filters are URL-driven** (search params mapped to `publicProductQuerySchema`):
  `category` (from the path segment), `search`, `minPrice`, `maxPrice`, `sort`
  (`newest|price_asc|price_desc|name_asc|name_desc`), `page`. Every change drives a
  new API request.
- **API:** `GET /api/products?...` (+ `GET /api/categories` for the nav/labels).

### `/product/:slug` → ProductDetail (`pages/ProductDetail.tsx`)
- **Renders:** breadcrumb (Home › Category › Product), `ProductGallery`, name,
  `Price` (resolved-variant price / `startingPrice` + struck `compareAtPrice` +
  discount %), stock status (In stock / Only N left / Sold out), the **dynamic
  `VariantPicker`**, `QuantityStepper` (bounded by stock), Add-to-Cart, SKU, and
  description / fabric / what's-included / care-instructions sections.
- **Dynamic variant resolution (CLAUDE.md §12):** one selector per admin-defined
  `variantGroups[]`; the selection resolves to a matching **active** `variants[]`
  entry by comparing `attributes`. Combinations that don't exist are **disabled**;
  combinations that exist but are out of stock are annotated **"(sold out)"**. A
  product with exactly one variant auto-selects it. The frontend never invents a
  combination.
- **API:** `GET /api/products/:slug` (variants are active-only, price-asc; category
  populated). 404 → the not-found empty state.

### `/cart` → Cart (`pages/Cart.tsx`)
- **Renders:** line items (image, name, attributes, SKU, quantity stepper, line
  total), a reconciliation banner, and an Order Summary (delivery-city input,
  subtotal, shipping estimate, estimated total, "Proceed to Checkout").
- **Server-authoritative reconciliation:** re-validates via `POST /cart/validate`
  whenever lines or the city change, then surfaces the server's verdict per line —
  **price-updated** notices (cached `unitPrice` vs returned), **quantity adjusted**
  ("Only N available"), and **unavailable** ("Out of stock" / "No longer available").
  Subtotal counts **available lines only**. If nothing is purchasable
  (`subtotal <= 0`), "Proceed to Checkout" is **disabled** with an explanatory note.
- **API:** `POST /api/cart/validate` (body `{ items:[{variantId,quantity}], city? }`).
  The CTA routes to `/checkout`.

### `/checkout` → Checkout placeholder (`pages/Checkout.tsx`)
Honest "Checkout opens in the next step" page (Back to cart / Continue shopping) so
the CTA isn't dead. Replaced by the real flow (auth + address + payment) in Phase 9.

### `*` → NotFound (`pages/NotFound.tsx`)
"404 Page not found" with Back to home / Browse the shop, inside the normal shell.

### Feature components (`client/src/components/product/`)
`ProductCard`, `ProductGrid`, `ProductGallery`, `VariantPicker`, `ProductFilters`.

---

## 7. Verification (Phase 8, 2026-08-22)

- **Static gate:** `build:shared` → client `typecheck` → `lint --max-warnings=0` →
  `build` (`tsc --noEmit && vite build`) all clean.
- **Live E2E** via the preview browser tools against the running server + live Atlas
  MongoDB, on a **real** minimal catalog seeded through the admin API (admin password
  read from `server/.env`, never on the command line): Home (real categories +
  products, logo/nav/footer/floating cart + WhatsApp present); Shop (category filter,
  search, sort, price range, pagination, and empty state all driving the API,
  confirmed via `preview_network`); Product (variant picker resolving to the correct
  active variant with price/stock updates, sold-out combos annotated, `compareAtPrice`
  struck + −18% badge, "Only 8 left"); Cart (`/cart/validate` reconciliation showing
  a price change + quantity adjustment + unavailable line at once; subtotal/shipping/
  estimated total correct; nothing-purchasable disables checkout); `/checkout`
  placeholder + NotFound; mobile (375px, no horizontal overflow) + desktop. Console
  clean throughout.
- **All seeded test data was deleted** afterward (3 products + their variants,
  2 categories) — the DB holds only the real admin account (CLAUDE.md §1). The
  temporary seeding script was removed from the repo.

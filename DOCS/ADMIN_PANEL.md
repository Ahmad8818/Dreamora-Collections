# ADMIN PANEL

Module-by-module map of the admin app: what each screen does, which API it
calls, and how the session/auth flow works. Written progressively — Phase 5
covers authentication, the app shell/nav, the shared component library, and the
Catalog modules (Dashboard, Categories, Products, Variants). Later modules
(Orders, Payments, Shipping, Deals, Hero, Top Bar, Customers, Reviews,
Settings) are present in the sidebar as disabled "Soon" entries and are filled
in from Phase 6 onward.

App: `@dreamora/admin` — React 18 + Vite (dev port **5174**) + Tailwind +
React Router v6 + TanStack Query v5 + Axios + React Hook Form + Zod (shared).
API base URL from `VITE_API_BASE_URL` (default `http://localhost:5000/api`).

---

## 1. Authentication & Session Flow

The admin login endpoint is **shared with customers** (`POST /api/auth/login`);
there is no separate admin-only login API. Authorization is enforced in two
independent places, and the frontend is never trusted for it:

- **Server (authoritative):** the entire `/api/admin/*` namespace is guarded
  once by `authenticate` + `authorizeRoles('admin')` in
  `server/src/routes/index.ts`. A non-admin token cannot touch any admin route
  regardless of what the UI shows.
- **Client (UX gate only):** after a successful login the admin app checks
  `user.role === 'admin'`; a customer account is rejected with *"This account
  is not authorized for admin access."* and no session is stored.

Token handling (`admin/src/lib/authToken.ts` + `admin/src/lib/axios.ts`):

| Concern | Implementation |
|---|---|
| Access token | Held **in memory only** (`authToken.ts`). Never written to `localStorage`/`sessionStorage`/cookies. Attached as `Authorization: Bearer <token>` by the axios **request** interceptor. |
| Refresh token | The server's **httpOnly, signed** cookie scoped to `/api/auth`. The browser sends it automatically because the axios instance sets `withCredentials: true`. The JS never reads it. |
| Silent refresh | On a `401` (except for `/auth/login`, `/auth/refresh`, `/auth/logout`), the axios **response** interceptor calls `POST /auth/refresh` once, updates the in-memory token, and retries the original request. |
| Single-flight | Concurrent 401s all await one shared `refreshPromise`, so N parallel failures trigger exactly one refresh, not N. |
| Refresh failure | Clears the in-memory token and calls `notifyUnauthorized()` → the app redirects to `/login`. |
| Session bootstrap | Access tokens are memory-only, so a page reload loses them. On mount, `AuthContext` attempts a silent `POST /auth/refresh`; a splash loader shows while pending; failure is treated as logged-out. This is why a mid-session reload keeps you signed in. |

Route protection (`admin/src/routes/`): `/login` is public; every other route
is nested under `RequireAdmin` (redirects to `/login` unless an authenticated
admin) and rendered inside `AdminShell`. Unknown paths bounce to `/`.

**Logout:** `POST /api/auth/logout` (invalidates the refresh-token version
server-side), clears the in-memory access token, redirect to `/login`.

Auth files: `admin/src/features/auth/AuthContext.tsx`, `admin/src/pages/Login.tsx`
(RHF + `zodResolver(loginSchema)` from `@dreamora/shared`),
`admin/src/routes/RequireAdmin.tsx`, `admin/src/lib/{axios,authToken,http}.ts`.

---

## 2. App Shell & Navigation

`admin/src/components/layout/` — `AdminShell` (outlet host + responsive
drawer), `Sidebar`, `Topbar`.

- **Sidebar** (navy, gold wordmark): renders the **full** documented module
  list (CLAUDE.md §10) with `lucide-react` icons and `NavLink` active states.
  Active in Phase 5: **Dashboard** `/`, **Categories** `/categories`,
  **Products** `/products`. All later modules render as muted, non-navigable
  "Soon" entries so the eventual scope is visible without pretending it works.
- **Topbar:** page context + the signed-in admin's name + **Logout**.
- Responsive: the sidebar collapses to a `framer-motion` drawer below `md`.

---

## 3. Shared Component Library

One definition per primitive in `admin/src/components/common/`, imported
everywhere (CLAUDE.md §5) — never re-implemented per page:

`Button`, `Input`, `Textarea`, `Select`, `FormField`, `Card`, `PageHeader`,
`Table`, `Pagination`, `StatusPill`, `EmptyState`, `Spinner`, `Skeleton`,
`Modal`, `ConfirmDialog`, `TagInput`, `ImageUploader`, `Toast`
(`ToastProvider` + `useToast`, no third-party lib).

Form primitives are `forwardRef` + RHF-friendly. `Toast` is the single
success/error surface for every mutation.

---

## 4. API Layer

`admin/src/lib/queryKeys.ts` — central query-key factory (`categories`,
`category(id)`, `products`, `productList(query)`, `product(id)`,
`variants(productId)`).
`admin/src/lib/apiError.ts` — `normalizeApiError()` turns the server envelope
`{ success:false, message, errors[] }` into a display `message` + optional
`fieldErrors` (e.g. mapping a slug/SKU **409** onto the RHF field).
`admin/src/lib/http.ts` — typed `apiGet/apiPost/apiPatch/apiDelete` that unwrap
the `{ success, data }` envelope to `data`.

TanStack Query hooks (`admin/src/hooks/`), all typed with shared types/inputs:

| Hook file | Hooks | Endpoints |
|---|---|---|
| `useCategoriesApi.ts` | `useCategories`, `useCreateCategory`, `useUpdateCategory`, `useDeleteCategory`, `useReorderCategories` | `GET/POST /admin/categories`, `PATCH/DELETE /admin/categories/:id`, `PATCH /admin/categories/reorder` |
| `useProductsApi.ts` | `useProducts(query)`, `useProduct(id)`, `useCreateProduct`, `useUpdateProduct`, `useDeleteProduct` | `GET /admin/products` (paginated/filtered/sorted), `GET/PATCH/DELETE /admin/products/:id`, `POST /admin/products` |
| `useVariantsApi.ts` | `useProductVariants(productId)`, `useCreateVariant`, `useUpdateVariant`, `useDeleteVariant` | `GET /admin/variants?productId=`, `POST /admin/variants`, `PATCH/DELETE /admin/variants/:id` |
| `useUploadImage.ts` | `useUploadImage` | `POST /admin/uploads/image` (multipart, field `image` + `folder`) |

**Cache-invalidation rule:** `startingPrice` is recomputed server-side from a
product's active variants, so every variant create/update/delete invalidates
the variant list **and** `product(id)` **and** the product lists — otherwise a
stale price lingers in the table. Product/category mutations invalidate their
own keys and surface success/error via `useToast`.

---

## 5. Dashboard (`/`)

`admin/src/pages/DashboardPage.tsx` — a minimal, **honest** landing page:
welcome header + real counts pulled from the existing list endpoints
(categories count, products count) and quick links to Categories/Products.
No fabricated metrics. Order/revenue KPIs come from real MongoDB aggregation
in later phases (CLAUDE.md §10) — they are deliberately absent, not faked.

---

## 6. Categories (`/categories`)

`admin/src/features/categories/{CategoriesPage,CategoryForm}.tsx`.

- **List:** `Table` (image thumb, name, slug, active `StatusPill`, sortOrder)
  from `useCategories()`. Reorder via up/down buttons → `useReorderCategories`
  posting `[{ id, sortOrder }]` (matches `reorderCategoriesSchema`; avoids a
  drag-and-drop dependency).
- **Create/Edit** in a `Modal`: RHF + `zodResolver(createCategorySchema |
  updateCategorySchema)`. Fields: `name` (req), `slug` (optional — auto from
  name), `description`, `image` (`ImageUploader`, folder `categories`),
  `isActive`, `sortOrder`, `seo.title`, `seo.description`.
- **Delete** via `ConfirmDialog`. The backend **409** (products still
  assigned) is surfaced verbatim as a toast — categories with products are
  never silently orphaned.

---

## 7. Products (`/products`, `/products/new`, `/products/:id`)

`admin/src/features/products/{ProductsPage,ProductEditPage,VariantGroupsEditor,
VariantsPanel,VariantForm}.tsx`.

- **List (`ProductsPage`):** filter bar (`search`, `category`, `status`
  all/active/inactive, `sort` from `PRODUCT_SORT_OPTIONS`), `Table` (image,
  name, category name, `startingPrice` via `formatPKR`, active pill, variant
  count), `Pagination` (`DEFAULT_PAGE_SIZE = 20`). Uses `useProducts(query)`
  with `keepPreviousData` so paging doesn't flash empty. `Product.category`
  may be a string or a populated `Category`; the display name is resolved from
  the categories list.
- **Create/Edit (`ProductEditPage`):** RHF + `zodResolver(createProductSchema
  | updateProductSchema)`. Fields: `name` (req), `slug` (optional, note that
  changing it affects SEO/URLs), `category` (req `Select`), `shortDescription`,
  `description`, `fabric`, `whatsIncluded` (`TagInput`), `careInstructions`,
  `tags` (`TagInput`), `images` (`ImageUploader` multi, folder `products`),
  `isActive`, `seo.{title,description,ogImage}`.
  - **VariantGroups editor:** add/remove groups (max 6), each a `name` + a
    value list (`TagInput`); client-side uniqueness checks for UX, server is
    the source of truth. New products start with `startingPrice: null`.
  - **Save flow:** create → navigate to the edit page (so variants can be
    added); edit → PATCH. A server **409** on slug is mapped onto the slug
    field.

### Variants (inside `ProductEditPage`, existing products only)

- **`VariantsPanel`:** `Table` of the product's variants (attributes summary,
  SKU, `price`/`compareAtPrice` via `formatPKR`, stock with low/out
  `StatusPill` using `lowStockThreshold`, active) from
  `useProductVariants(productId)`.
- **`VariantForm` (`Modal`):** RHF + `zodResolver(createVariantSchema |
  updateVariantSchema)`. Attributes render **dynamically** — one `Select` per
  `product.variantGroups`, options = that group's values. Fields: `price` (req,
  >0), `compareAtPrice` (nullable; must be > price), `stock`,
  `lowStockThreshold` (default 5), `weightKg` (req ≥0), `sku` (optional —
  auto-generated if blank), `images` (`ImageUploader`, folder `variants`),
  `isActive`. `updateVariantSchema` omits `product` and relaxes `price`/
  `weightKg` and is used directly for edits.
- Backend **409** (duplicate combination / duplicate SKU) and **400**
  (attribute-rule violations) surface as clean form/toast errors. Any variant
  change invalidates `product(id)` so the recomputed `startingPrice` refreshes.

---

## 8. Verification (Phase 5)

- **Static gate (the real completion bar, mirroring the Phase 4 lesson that a
  passing dev server ≠ a passing build):** `pnpm build:shared`,
  `pnpm --filter @dreamora/admin typecheck`, `lint` (`--max-warnings=0`), and
  `build` (`tsc --noEmit` + `vite build`) all clean on 2026-08-19.
- **Live E2E through the UI** against the compiled server on :5000 with the
  seeded admin: admin login (customer rejected at the client gate), mid-session
  reload → silent refresh keeps the session, logout → `/login`; category CRUD +
  reorder + the delete-409 guard; product create with variant groups + image
  upload + list filter/search/sort/paginate; variant create with dynamic
  attribute selects, duplicate-combination **409**, low-stock pill, and
  server-side `startingPrice` recompute. All test data was removed afterward
  (no dummy data left in the DB — CLAUDE.md §1).

**Known non-blocking note:** the production JS bundle is ~575 kB (one chunk >
500 kB). Vite emits a code-splitting advisory; bundle-splitting is deferred to
Phase 14 (Performance) and is not an error.

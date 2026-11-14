# Changelog

All notable changes to Dreamora Collections are logged here, phase by phase.

## 2026-08-13 - Phase 0: Project Planning & Documentation
- Created monorepo structure: admin/, client/, server/, packages/shared/, DOCS/
- Created CLAUDE.md with full architecture, business rules, confirmed tech
  stack (TypeScript, pnpm workspaces, no Redis/Kafka/GraphQL/microservices)
  and the 16-phase development plan
- Created full DOCS/ documentation set
- Created root workspace config: pnpm-workspace.yaml, root package.json,
  .gitignore
- Confirmed shared-code strategy: framework-agnostic code (types, Zod
  schemas, constants, pure utils) lives once in packages/shared; UI
  primitives live once per app in components/common/
- Added a separate package.json to each workspace package (server/, admin/,
  client/, packages/shared/) with its own name and scripts; root
  package.json now holds only workspace-wide convenience scripts, no app
  dependencies

## 2026-08-14 - Phase 1: Project Foundation
- packages/shared: real source added - brand colors, OrderStatus/
  PaymentStatus/PaymentMethodType enums, pagination constants, ApiResponse/
  PaginatedResult types, formatPKR/slugify utils, barrel export, tsconfig,
  eslint config
- server: env.ts (Zod-validated env, fails fast on boot), logger.ts (pino),
  db.ts (Mongoose connect/disconnect), ApiError + asyncHandler,
  errorHandler + notFound middleware, app.ts (helmet, strict CORS, rate
  limit, cookies, pino-http logging, /health route), server.ts (graceful
  shutdown), .env.example, eslint config
- admin: Vite/TS/Tailwind config wired to shared brand colors, axios +
  TanStack Query singletons, shared Button primitive, AdminShell layout
  placeholder, BootCheck page + router, .env.example
- client: same foundation as admin, StoreShell layout placeholder,
  VITE_WHATSAPP_NUMBER reserved in .env.example
- Root: .editorconfig, .prettierrc.json, .prettierignore added; root
  package.json scripts expanded (build:*, lint:all, typecheck:all)
- Verified: every package.json/tsconfig JSON file parses; every .ts/.tsx
  file passes a brace/paren balance check. `pnpm install` and real boot
  could not be run in this sandbox (no network access) - must be verified
  locally.
- No database models, real API routes, or real pages built yet - that
  starts in Phase 2 (backend) and Phase 5/8 (admin/client UI)

## 2026-08-14 - Phase 2: Backend Database & Core Architecture
- Added 15 Mongoose models with a shared toJSON plugin/base schema options
  convention: User, Address, Category, Product, ProductVariant, Deal,
  Order, PaymentMethod, PaymentVerification, ShippingRule,
  ShippingSettings, Review, ReviewPrompt, HeroSlide, AnnouncementBar, plus
  models/index.ts barrel export
- Added utils/apiResponse.ts, utils/paginate.ts, middleware/validate.ts
  (Zod), middleware/upload.ts (Multer memory storage, MIME/size validated),
  config/cloudinary.ts
- Added types/express.d.ts (Request.user augmentation for Phase 3 auth)
- Added routes/index.ts central aggregator; app.ts now mounts it and adds
  express-mongo-sanitize for Mongo query-injection safety
- DOCS/DATABASE.md filled in with full schema/index/rationale for every
  model
- Verified: all JSON configs parse, all .ts files pass brace/paren balance
  check. Real DB connection must be verified locally (no network access in
  this build environment)
- No services, controllers, mounted domain routes, or auth yet - that is
  Phase 3

## 2026-08-15 - Phase 3: Authentication & User System
- packages/shared: Pakistani phone regex + normalizePakistaniPhone,
  register/login/updateProfile Zod schemas (shared authoritative
  validation contract)
- server: bcrypt password hashing (12 rounds), disposable-email check via
  bundled disposable-email-domains package (no network/API key), JWT
  access+refresh sign/verify, HTTP-only signed refresh cookie scoped to
  /api/auth, Nodemailer config + email service + welcome email template
  (SMTP-optional, never blocks the flow it's triggered from), full
  auth.service.ts (register/login/refresh/logout/profile), thin
  auth.controller.ts, authenticate + authorizeRoles middleware,
  authLimiter rate limiter
- /api/auth routes mounted: register, login, refresh, logout, GET/PATCH me
- seed:admin script added (idempotent, reads ADMIN_* from server/.env,
  intentionally not part of the main env schema)
- DOCS/AUTHENTICATION.md and DOCS/API_DOCUMENTATION.md written with full
  real content
- Decision: logout invalidates all sessions for a user at once
  (refreshTokenVersion-based, no per-device store since Redis is
  intentionally excluded) - documented as a stated trade-off
- Verified: all JSON configs parse, all new files structurally reviewed.
  Live auth flow against running server + MongoDB must be verified
  locally (no network access in this build environment)
- No catalog, cart/checkout, or orders yet - that is Phase 4

## 2026-08-19 - Phase 4: Catalog System (backend)
- packages/shared: catalog Zod validation schemas (create/update category,
  product, variant; public/admin product query; reorder; id/slug params) and
  catalog TypeScript types (Category, Product, ProductVariant, inputs, query
  types) - the authoritative contract reused by server writes and, later, the
  admin forms
- server: reusable Cloudinary upload service (folder allowlist:
  products/categories/variants/hero/payment/reviews; streams buffer, persists
  only secure_url; fails loudly if CLOUDINARY_* unset) + generic
  POST /api/admin/uploads/image endpoint
- server: category service/controller/routes - public (active only, display
  order) + admin CRUD + drag reorder; delete blocked (409) while products are
  still assigned; slug never silently re-slugged on rename
- server: product service/controller/routes - public list (category/price/
  search/sort filters, active only) + slug detail with embedded active
  variants + populated category; admin list (all) + id detail with all
  variants; category existence validated; delete cascades to variants;
  startingPrice always starts null
- server: variant service/controller/routes - dynamic variant-group
  validation + canonical-casing normalization, order-independent combination
  uniqueness (409), auto SKU generation, compareAtPrice > price invariant,
  startingPrice recompute (lowest active variant price, or null) on every
  create/update/delete
- server: whole /api/admin namespace guarded once (authenticate +
  authorizeRoles('admin')) in routes/index.ts; public /categories and
  /products mounted
- **Ran the real compiled server against live MongoDB for the first time**
  (the local verification Phases 1-3 deferred): admin seed + login works,
  Mongo connects, 29/29 end-to-end catalog checks pass, raw wire JSON clean.
  Fixed two production-only bugs surfaced by this (both green under
  typecheck/build/lint and `pnpm dev`, both broken on the compiled path):
  - **Bug 1 (boot crash):** `disposable-email-domains` JSON import needed
    `with { type: 'json' }` under pure Node ESM; tsx had hidden it. Fixed in
    utils/disposableEmail.ts.
  - **Bug 2 (contract drift):** `.lean()` reads bypass the toJSON transform, so
    reads returned `_id`/`__v` while writes returned `id`. Added
    utils/serialize.ts and applied it at the sendSuccess choke point so every
    response (list/detail/write/populated/embedded) uses `{ id }`.
  Both documented in DOCS/TROUBLESHOOTING.md with the tsx-vs-Node lesson.
- DOCS/PRODUCT_SYSTEM.md, DOCS/VARIANT_SYSTEM.md, DOCS/INVENTORY.md filled in;
  DOCS/API_DOCUMENTATION.md catalog section added; DOCS/TROUBLESHOOTING.md
  populated
- No cart/checkout/orders yet - that is Phase 7 (backend); admin catalog UI is
  Phase 5, storefront is Phase 8

## 2026-08-20 - Phase 5: Admin Catalog Management (UI)
- admin: real authentication + session handling - in-memory access token
  (never persisted), httpOnly refresh cookie via `withCredentials`, axios
  request interceptor (Bearer) + response interceptor (single-flight
  401->refresh->retry), silent refresh on app mount (splash while pending),
  AuthContext/useAuth, Login page (RHF + shared loginSchema) with a
  client-side `role === 'admin'` gate on the customer-shared login endpoint,
  RequireAdmin route guard, logout
- admin: branded app shell - navy Sidebar with the full documented module list
  (Dashboard/Categories/Products active; all later modules shown as disabled
  "Soon"), Topbar with admin name + logout, responsive framer-motion drawer
  under md
- admin: shared component library, one definition each in components/common/
  (Button, Input, Textarea, Select, FormField, Card, PageHeader, Table,
  Pagination, StatusPill, EmptyState, Spinner, Skeleton, Modal, ConfirmDialog,
  TagInput, ImageUploader, Toast) - imported everywhere, never re-implemented
- admin: API layer - central queryKeys factory, normalizeApiError (server
  envelope -> display message + field errors for slug/SKU 409s), typed
  http helpers, and TanStack Query hooks for categories/products/variants/
  uploads; variant writes invalidate product + product-list keys so the
  server-recomputed startingPrice never goes stale
- admin: Categories module - table + reorder (up/down -> reorderCategoriesSchema,
  no drag-drop dep) + modal CRUD form (shared Zod schemas), delete-409
  ("products still assigned") surfaced verbatim
- admin: Products module - list with server-side search/category/status/sort
  filters + pagination (keepPreviousData), create/edit page with a
  VariantGroups editor (max 6 groups), multi-image upload, and SEO fields;
  create -> navigate to edit so variants can be added; slug 409 mapped onto
  the field
- admin: Variants (inside the product editor) - dynamic per-group attribute
  selects driven by the product's variantGroups, price/compareAtPrice/stock/
  lowStockThreshold/weight/SKU/images, duplicate-combination 409 + bad-attribute
  400 surfaced cleanly, low/out-of-stock StatusPills
- admin: Dashboard - honest minimal landing (real category/product counts +
  quick links); no fabricated order/revenue metrics (those are later phases)
- Added @hookform/resolvers to admin for zodResolver with the shared schemas;
  loaded brand fonts (Playfair Display + Inter) in admin/index.html; mounted
  QueryClientProvider + Auth + Toast providers; removed the Phase-1 BootCheck
  route
- Verified: `build:shared`, admin `typecheck`, `lint` (--max-warnings=0), and
  `build` (tsc --noEmit + vite build) all clean; full live E2E through the UI
  against the compiled server + live MongoDB (login + customer-rejection gate,
  mid-session reload silent refresh, logout; category CRUD/reorder/delete-409;
  product create with variant groups + image upload + list filters; variant
  create with dynamic selects + duplicate 409 + low-stock pill + startingPrice
  recompute). Real admin password restored via seed:admin after E2E; all test
  data removed from the DB (no dummy data left behind - CLAUDE.md §1)
- Known non-blocking note: admin production JS bundle ~575 kB (one chunk >
  500 kB); Vite code-splitting advisory only - deferred to Phase 14
  (Performance)
- No shipping/payment config, cart/checkout, or orders in the UI yet -
  shipping & payment configuration (backend) is Phase 6

## 2026-08-21 - Phase 6: Shipping & Payment Configuration (backend + admin UI)
- packages/shared: shipping Zod schemas (updateShippingSettings, create/update
  shipping rule, public quote query - city trimmed+lowercased, charge 0..1e6)
  + shipping types (ShippingSettings, ShippingRule, ShippingQuote); payment Zod
  schemas (create/update payment method, reorder) with the shared
  manualMethodIsPayable refine + PAYABLE_MESSAGE + PaymentMethod type - one
  authoritative contract reused by the server writes and the admin forms
- server: shipping service/controller/routes - ShippingSettings singleton
  (upsert via findOneAndUpdate, created with the Rs.200 model default if
  absent) + per-city ShippingRule CRUD (unique city index, 409 on
  create/rename collision, 404 on missing); resolveShippingCharge(city?) is the
  SOLE authority (active city rule else default; paused rule falls back),
  returning { city, charge, isDefault }
- server: public GET /shipping/quote?city= (city optional -> default; unknown
  city -> default, never an error) - display-only; checkout will recompute
  server-side in Phase 7
- server: payment-method service/controller/routes - public GET
  /payment-methods (active only, sortOrder then label; exposes account details
  on purpose) + admin CRUD + PATCH /reorder (declared before /:id). One config
  per type (409 on duplicate); type is create-only/immutable (absent from the
  update schema); manual methods (Bank Transfer/Easypaisa/JazzCash) must carry
  >=1 payable detail - re-checked against the MERGED doc on update (400)
- server: /shipping + /payment-methods mounted public; /admin/shipping +
  /admin/payment-methods added under the single existing /api/admin guard
- admin: Shipping screen (/shipping) - default-charge form (dirty-gated Save,
  re-baselined via RHF reset after save) + city-rules table with modal CRUD
  (shared schemas) + ConfirmDialog delete; duplicate-city 409 surfaced as a
  toast
- admin: Payment Methods screen (/payment-methods) - per-method cards,
  new-method type select restricted to not-yet-configured types (disabled +
  note when all four exist), manual-only account fieldset with the shared
  payable refine, read-only immutable type on edit, up/down reorder with
  boundary disables, QR upload to Cloudinary folder `payment`; both wired into
  the sidebar (Shipping, Payment Methods) and router behind RequireAdmin
- Decisions: one payment method per type in v1 (edit the existing one instead
  of adding a second); no free-shipping threshold; weightKg stays stored per
  variant for a future courier API but is unused in the v1 charge
- Fixed a minor admin bug found during E2E: the default-charge Save button
  stayed enabled after a successful save because RHF isDirty compared against a
  stale mount-time baseline - added reset(values) after the mutation so it
  re-disables until the next real edit
- DOCS/SHIPPING.md and DOCS/PAYMENTS.md (config portion; verification flow noted
  as Phase 10) filled in; DOCS/API_DOCUMENTATION.md Phase 6 section added
- Verified 2026-08-21: build:shared + admin typecheck/lint(--max-warnings=0)/
  build all clean; full live UI E2E against the compiled server + live MongoDB
  (shipping: settings load, singleton PATCH round-trip, city-rule create/
  duplicate-409/edit/delete; payments: COD + manual create, payable-refine
  block, type filtering + all-configured disable, reorder, immutable-type edit,
  delete). All E2E test data and temporary credential bridges removed - no dummy
  data left behind (CLAUDE.md §1)
- Manual payment verification (transaction ID + screenshot, admin verify/reject)
  is Phase 10; cart/checkout that consumes the shipping quote is Phase 7

## 2026-08-21 - Phase 7: Cart & Checkout Backend (server-only)
- packages/shared: pure whole-PKR money utils (computeLineTotal,
  computeSubtotal, computeOrderTotal = max(0, subtotal+shipping-discount)) that
  the storefront will reuse for display so client/server math never drifts;
  cart Zod schemas (cartLineSchema - quantity int 1..99; validateCartSchema -
  items 1..50, optional city) + order Zod schemas (shippingAddressInputSchema -
  Pakistani phone refine+normalize, mirrors the Order snapshot fields exactly;
  createOrderSchema; orderListQuerySchema; cancelOrderSchema); order domain
  types (Order, OrderItem, ShippingAddressSnapshot, OrderStatusHistoryEntry) +
  cart-validate response types (ValidatedCart, ValidatedCartLine, CartLineIssue)
  - the authoritative contract reused by the server and, later, the storefront
- server: stateless cart service/controller/route - POST /api/cart/validate
  (public, guest-accessible) re-prices every line from the DB and reports
  problems PER LINE (available/quantityAdjusted/issue: unavailable|out_of_stock|
  limited_stock), never 400s on bad lines, never reserves stock; returns subtotal
  (available lines only), a live shipping quote, estimatedTotal, and
  hasUnavailableItems/hasAdjustments; duplicate variant lines merged
- server: order service/controller/route - POST /api/orders (create),
  GET /api/orders (list mine, paginated newest-first), GET /api/orders/:id
  (ownership-scoped, 404 if not mine), POST /api/orders/:id/cancel; every route
  authenticate + authorizeRoles('customer') (auth required only at checkout,
  CLAUDE.md §2/§8)
- server: createOrder is the sole authority on price/stock/shipping/total -
  resolves paymentMethodId (404 missing / 400 inactive) and snapshots method.type;
  merges duplicate lines; validates every line (exists -> active -> product active
  -> stock>=qty) with NOTHING decremented (missing/inactive -> 400, insufficient
  stock -> 409, per-item errors[]); re-prices from variant.price; computes
  subtotal/shipping (resolveShippingCharge)/total server-side; paymentStatus
  PENDING (COD) vs VERIFICATION_PENDING (manual); then in ONE transaction
  decrements each line with a guarded conditional update
  (updateOne({_id, stock:{$gte:qty}}, {$inc:{stock:-qty}}, {session}) ->
  modifiedCount!==1 -> 409 rollback, so concurrent oversell is impossible) and
  Order.create in the same session; order number DRM-YYMMDD-XXXXX (unique-indexed,
  re-rolled on collision)
- server: cancelMyOrder re-reads the order inside a transaction, refuses (409) if
  orderStatus is in NON_CANCELLABLE_ORDER_STATUSES (SHIPPED/OUT_FOR_DELIVERY/
  DELIVERED/CANCELLED), else restocks each line ($inc:+qty, the exact inverse of
  the creation decrement), sets CANCELLED/cancelledAt/cancelReason, appends
  statusHistory - all atomic
- server: added checkoutLimiter (10/min) on POST /orders to prevent
  order/stock-decrement spam; disabled under NODE_ENV=test (skip) so the E2E
  suite is deterministic; /cart + /orders mounted in the public block of
  routes/index.ts (NOT under the /api/admin guard)
- Decisions: stateless cart (client owns it in localStorage for guests + logged-in
  users; no Cart collection - matches "cart does not reserve stock"); inline
  shipping address on the order (saved-address CRUD is Phase 9); checkout takes
  paymentMethodId not a raw type string; no discount engine (discountAmount=0,
  deals are Phase 12); atomic decrement in a transaction with no
  compensating-rollback fallback (they run Atlas -> replica set -> transactions
  supported; documented the replica-set requirement instead)
- DOCS: ORDERS.md written full (two independent status machines, snapshot design,
  checkout algorithm, cancellation rule, cart validation, ownership scoping,
  endpoints); INVENTORY.md §3 updated to implemented (+ restock-on-cancel, code
  location); API_DOCUMENTATION.md Cart & Checkout section added + "Not yet built"
  trimmed; ENVIRONMENT_VARIABLES.md NODE_ENV now includes test + MongoDB
  replica-set requirement note on MONGO_URI; TROUBLESHOOTING.md entries #5
  (txn-requires-replica-set) and #6 (checkout 429 under test) added
- Verified 2026-08-21: static gate green - build:shared + server typecheck +
  lint(--max-warnings=0) + build all clean; live E2E (61/61 "ALL GREEN") against
  the **compiled** server (node dist/server.js) + live Atlas MongoDB: cart
  validate happy/over-qty/inactive-flagged; COD -> 201 PENDING + decrement;
  manual -> 201 VERIFICATION_PENDING + decrement; empty/all-invalid -> 400 with
  stock untouched; concurrent oversell -> exactly one 201/one 409 with final
  stock 0; ownership scoping (foreign order -> 404, second customer sees 0,
  unauth -> 401); cancel-before-ship -> 200 + restock, re-cancel -> 409,
  cancel-after-SHIPPED -> 409 + no restock. Temporary E2E harness deleted after
  the run; DB left pristine with only the real admin account (no dummy data -
  CLAUDE.md §1)
- No storefront/cart UI (Phase 8), checkout UI + customer account + saved
  addresses (Phase 9), admin order management + payment verify/reject (Phase 10),
  tracking timeline + reviews (Phase 11), deals affecting totals (Phase 12), or
  order emails (Phase 13) yet

## 2026-08-22 - Phase 8: Client Shopping Experience
- Built the real customer storefront on top of the Phase 4/6/7 public API
  (client/ was previously only the Phase-1 scaffold). Storefront has its own
  visual language, same brand tokens from @dreamora/shared; React components
  are NOT shared with admin (CLAUDE.md §5). Client-only phase - no
  @dreamora/shared changes and no new dependencies
- Foundation (no auth - every Phase-8 endpoint is public; the 401-refresh
  interceptor + AuthContext land in Phase 9): lib/http.ts (typed envelope
  unwrappers apiGet/apiPost), lib/apiError.ts (normalizeApiError),
  lib/queryKeys.ts factory; kept the single axios instance (withCredentials)
  + queryClient; App.tsx providers (QueryClient -> Toast -> Cart -> router);
  index.html Google Fonts (Inter + Playfair Display) + favicon/OG set to the
  logo; committed logo copied to client/public/dreamora-logo.png; removed the
  Phase-1 BootCheck page
- Storefront component library (one definition each in components/common/,
  imported everywhere): Button, Container, Card, Price (formatPKR + struck
  compareAtPrice + computed discount %), Badge (Sale/Low stock/Sold out from
  real data), QuantityStepper (bounded by stock), Input, Select, Skeleton,
  Spinner, EmptyState, Pagination (over PaginatedResult), Drawer
  (framer-motion), Logo, Toast (ToastProvider + useToast, no third-party lib)
- Layout: Navbar (logo -> /, category nav from useCategories, search box ->
  /shop?search=, cart button with live item-count badge), Footer, FloatingCart
  Button, WhatsAppButton (rendered only when VITE_WHATSAPP_NUMBER is set -
  never a hardcoded placeholder number), CartDrawer (framer-motion mini-cart),
  StoreShell (real shell as the router layout route)
- Cart state (features/cart/CartContext.tsx): client-owned useReducer +
  localStorage (key dreamora_cart) for guests and logged-in users alike; never
  reserves stock (Phase 7 decision); each line stores variantId + quantity +
  a display snapshot (productSlug/productName/image/attributes/sku/cached
  unitPrice) so the badge/mini-cart render with no round-trip; actions
  addItem/setQty/removeItem/clear; selectors items/itemCount/cached subtotal
- Hooks: useCategories, useProducts(query), useProduct(slug),
  useShippingQuote(city?) (useQuery, keepPreviousData for lists), and
  useValidateCart() (useMutation -> POST /cart/validate)
- Pages + routing (AppRouter as a layout route with errorElement): Home (real
  categories + newest products, static on-brand hero - no fabricated deals;
  hero/announcement/deals backends are Phase 12); Shop /shop +
  /shop/:categorySlug (URL-search-param filters mapped to
  publicProductQuerySchema: category/search/minPrice/maxPrice/sort/page,
  Pagination, loading Skeletons, EmptyState); ProductDetail /product/:slug
  (breadcrumb, gallery, Price, dynamic VariantPicker - one selector per
  admin-defined variantGroups, resolves the selection to a matching active
  variant, disables non-existent combos and annotates sold-out ones, frontend
  never invents a combination; QuantityStepper bounded by stock; Add-to-Cart);
  Cart /cart (POST /cart/validate reconciliation: price-updated notices,
  quantity-adjusted, unavailable lines; subtotal of available lines only;
  nothing-purchasable disables "Proceed to Checkout"); /checkout honest
  placeholder (real flow is Phase 9); NotFound
- Feature components (components/product/): ProductCard, ProductGrid,
  ProductGallery, VariantPicker, ProductFilters
- Decisions: server remains the sole authority on price/stock/shipping/totals -
  the client caches a display snapshot for instant render but every money/stock
  decision on the Cart page comes from /cart/validate (client values are
  display-only); dynamic variant resolution never invents a combination -
  it only selects among backend-defined active variants; no auth surface yet
  (public reads only) - checkout CTA routes to a placeholder rather than a dead
  link
- DOCS: CLIENT_APP.md filled in (foundation + component library + layout + cart
  state + hooks + per-page API/flows + verification); DEVELOPMENT_PHASES.md
  Phase 8 -> COMPLETED 2026-08-22 with task detail; CLAUDE.md §24 status flip +
  full Phase 8 narrative
- Verified 2026-08-22: static gate green - build:shared + client typecheck +
  lint(--max-warnings=0) + build (tsc --noEmit && vite build) all clean; full
  live browser E2E (preview tools) against the running server + live Atlas
  MongoDB on a REAL minimal seeded catalog (admin password read from
  server/.env, never on the command line): Home (real categories + products,
  logo/nav/footer/floating cart + WhatsApp present); Shop (category/search/
  sort/price-range/pagination all drive the API via preview_network + empty
  state); Product (variant picker resolving the correct active variant,
  sold-out combos annotated, struck compareAtPrice + -18% badge, "Only 8
  left"); Cart (/cart/validate showing a price change + quantity adjustment +
  unavailable line at once; subtotal/shipping/estimated total correct;
  nothing-purchasable disables checkout); /checkout placeholder + NotFound;
  mobile (375px, no horizontal overflow) + desktop; console clean throughout.
  All seeded test data deleted afterward (3 products + variants, 2 categories)
  and the temporary seeding script removed - DB holds only the real admin
  account (no dummy data - CLAUDE.md §1)
- Not built yet (phase discipline): login/register UI + customer AuthContext +
  401-refresh interceptors, checkout flow, My Orders/tracking, account, saved
  addresses (Phase 9); admin order management + payment verify/reject
  (Phase 10); reviews (Phase 11); dynamic hero/announcement bar/deals + real
  dashboard metrics (Phase 12); order emails (Phase 13); SEO/perf/a11y
  hardening + bundle code-splitting (Phase 14)

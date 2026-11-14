# Development Phases

Full narrative detail for each phase lives in CLAUDE.md section 24. This
file is the fast-scan checklist.

- [x] **Phase 0** - Project Planning & Documentation — COMPLETED 2026-08-13
- [x] **Phase 1** - Project Foundation — COMPLETED 2026-08-14
      - [x] packages/shared: tsconfig, eslint, brand colors, order/payment
            enums, pagination constants, API response types, currency/slug
            utils, barrel export
      - [x] server: env validation, logger, db connection module, ApiError,
            asyncHandler, error handler + not-found middleware, Express app
            assembly (helmet/cors/rate-limit/cookies/logging), health route,
            entrypoint with graceful shutdown
      - [x] admin: Vite/TS/Tailwind config, axios + query client singletons,
            shared Button primitive, AdminShell layout placeholder,
            boot-check page + router
      - [x] client: same foundation as admin, StoreShell layout placeholder,
            WhatsApp env var reserved
      - [x] root tooling: .editorconfig, prettier config, expanded root
            scripts
      - [x] Real `pnpm install` + boot verification — verified locally
            2026-08-19 (compiled server boots, `/health` responds, admin
            login works against live MongoDB)
- [x] **Phase 2** - Backend Database & Core Architecture — COMPLETED 2026-08-14
      - [x] 15 Mongoose models (User, Address, Category, Product,
            ProductVariant, Deal, Order, PaymentMethod,
            PaymentVerification, ShippingRule, ShippingSettings, Review,
            ReviewPrompt, HeroSlide, AnnouncementBar) + barrel export
      - [x] shared mongoose toJSON plugin + base schema options
      - [x] apiResponse helpers, pagination helper, Zod validate middleware
      - [x] Cloudinary config + Multer upload middleware (memory storage,
            MIME/size validated)
      - [x] Express Request.user type augmentation
      - [x] central route aggregator (routes/index.ts) wired into app.ts
      - [x] express-mongo-sanitize added for Mongo query safety
      - [x] DOCS/DATABASE.md filled in with full schema rationale
      - [x] Real `mongoose.connect` verification against a live MongoDB —
            verified locally 2026-08-19 (models exercised via catalog CRUD)
- [x] **Phase 3** - Authentication & User System — COMPLETED 2026-08-15
      - [x] shared: Pakistani phone util + normalizer, register/login/
            update-profile Zod schemas
      - [x] server: bcrypt password hashing, disposable-email check
            (bundled package, no network), JWT access+refresh sign/verify,
            HTTP-only signed refresh cookie, Nodemailer + welcome email
            (SMTP-optional), full auth service (register/login/refresh/
            logout/profile), thin controller, authenticate +
            authorizeRoles middleware, auth-specific rate limiter
      - [x] /api/auth routes mounted (register, login, refresh, logout,
            me GET/PATCH)
      - [x] seed:admin script (idempotent, reads ADMIN_* from .env)
      - [x] DOCS/AUTHENTICATION.md + DOCS/API_DOCUMENTATION.md filled in
      - [x] Real registration/login/refresh flow verified against a live
            server + MongoDB — verified locally 2026-08-19 (admin login +
            Bearer-guarded admin routes exercised end-to-end)
- [x] **Phase 4** - Catalog System (backend) — COMPLETED 2026-08-19
      - [x] shared: catalog Zod validation schemas + TypeScript types
            (category, product, variant, queries, params) — the authoritative
            contract reused by server writes and later admin forms
      - [x] reusable Cloudinary upload service (folder allowlist, secure_url
            only) + generic POST /admin/uploads/image endpoint
      - [x] category service/controller/routes: public (active, ordered) +
            admin CRUD + reorder; delete blocked while products assigned;
            no silent re-slug on rename
      - [x] product service/controller/routes: public list (filters, active
            only) + slug detail (embedded active variants + populated
            category); admin list (all) + id detail (all variants); delete
            cascades to variants; startingPrice starts null
      - [x] variant service/controller/routes: dynamic-group validation +
            canonical-casing normalization, combination uniqueness (409), auto
            SKU, compareAtPrice > price invariant, startingPrice recompute on
            every create/update/delete
      - [x] whole /api/admin namespace guarded once (authenticate +
            authorizeRoles('admin'))
      - [x] DOCS: PRODUCT_SYSTEM, VARIANT_SYSTEM, INVENTORY filled in;
            API_DOCUMENTATION catalog section; TROUBLESHOOTING populated
      - [x] Verified locally 2026-08-19 against the **compiled** server + live
            MongoDB: typecheck/lint/build green, 29/29 end-to-end catalog
            checks pass, raw JSON contract clean; fixed two production-only
            bugs (JSON import attribute, lean-vs-toJSON serialization)
- [x] **Phase 5** - Admin Catalog Management — COMPLETED 2026-08-20
      - [x] admin auth/session: in-memory access token (never persisted),
            httpOnly refresh cookie, axios request(Bearer) + response
            (single-flight 401->refresh->retry) interceptors, silent refresh
            on mount, AuthContext/useAuth, Login (shared loginSchema) with a
            client-side admin-role gate on the customer-shared endpoint,
            RequireAdmin guard, logout
      - [x] branded app shell: navy Sidebar (full module list; Dashboard/
            Categories/Products active, later modules disabled "Soon"), Topbar
            (admin name + logout), responsive drawer under md
      - [x] shared component library (one definition each in components/common/):
            Button, Input, Textarea, Select, FormField, Card, PageHeader,
            Table, Pagination, StatusPill, EmptyState, Spinner, Skeleton,
            Modal, ConfirmDialog, TagInput, ImageUploader, Toast
      - [x] API layer: queryKeys factory, normalizeApiError, typed http
            helpers, TanStack Query hooks (categories/products/variants/
            uploads) with startingPrice-aware cache invalidation
      - [x] Categories module: table + reorder + modal CRUD (shared Zod),
            delete-409 surfaced verbatim
      - [x] Products module: list (search/category/status/sort filters +
            pagination) + create/edit page with VariantGroups editor, multi-
            image upload, SEO fields, slug-409 mapped onto the field
      - [x] Variants (in product editor): dynamic per-group attribute selects,
            price/compareAt/stock/threshold/weight/SKU/images, duplicate-409 +
            bad-attribute-400 handling, low/out-of-stock pills
      - [x] Dashboard: honest minimal landing (real counts, no fabricated
            metrics)
      - [x] Verified 2026-08-20: build:shared + admin typecheck/lint(
            --max-warnings=0)/build all clean; full live UI E2E against the
            compiled server + live MongoDB; real admin password restored via
            seed:admin; all test data removed from the DB
- [x] **Phase 6** - Shipping & Payment Configuration — COMPLETED 2026-08-21
      - [x] shared: shipping Zod schemas + types (settings, rule, quote) and
            payment-method Zod schemas + type, with the manualMethodIsPayable
            refine — one contract for server writes and admin forms
      - [x] server: shipping service/controller/routes — ShippingSettings
            singleton (upsert) + per-city ShippingRule CRUD (unique city,
            409 on collision); resolveShippingCharge is the sole authority
            (active city rule else default); public GET /shipping/quote
      - [x] server: payment-method service/controller/routes — public list
            (active only) + admin CRUD + reorder; one config per type (409),
            type immutable, manual methods must be payable (re-checked on the
            merged update)
      - [x] server: /shipping + /payment-methods mounted public; admin routes
            under the single existing /api/admin guard
      - [x] admin: Shipping screen (default-charge form + city-rules CRUD) and
            Payment Methods screen (type-restricted create, manual-only
            fieldset, reorder, immutable-type edit); both in the sidebar +
            router
      - [x] DOCS: SHIPPING + PAYMENTS (config; verification flow = Phase 10)
            filled in; API_DOCUMENTATION Phase 6 section added
      - [x] Verified 2026-08-21: build:shared + admin typecheck/lint/build
            clean; full live UI E2E against the compiled server + live MongoDB;
            all test data + temp credential bridges removed
- [x] **Phase 7** - Cart & Checkout Backend — COMPLETED 2026-08-21
      - [x] shared: pure money utils (computeLineTotal/Subtotal/OrderTotal),
            cart Zod schemas (line qty 1..99, items 1..50, optional city) +
            order Zod schemas (inline Pakistani-phone shipping address mirroring
            the Order snapshot, createOrder/list/cancel), order + cart-validate
            TypeScript types — the authoritative contract reused server-side and
            later by the storefront
      - [x] server: stateless cart service/controller/route — POST /cart/validate
            (public), re-prices per line from the DB, flags unavailable/
            out_of_stock/limited_stock without 400ing, never reserves stock,
            merges duplicate lines, returns subtotal(available only)+live shipping
            quote+estimatedTotal
      - [x] server: order service/controller/route — createOrder (payment-method
            resolve 404/400, per-line validate with nothing decremented,
            server-side re-price + totals, guarded atomic $inc decrement + Order
            snapshot in ONE transaction, DRM-YYMMDD-XXXXX number), listMyOrders
            (paginated), getMyOrder (ownership-scoped 404), cancelMyOrder
            (transaction: 409 if non-cancellable, else restock + CANCELLED)
      - [x] server: checkoutLimiter (10/min, skipped under NODE_ENV=test) on
            POST /orders; /cart + /orders mounted public (not under /api/admin)
      - [x] DOCS: ORDERS.md written full; INVENTORY.md §3 -> implemented (+restock,
            code path); API_DOCUMENTATION.md Cart & Checkout section + trimmed
            "Not yet built"; ENVIRONMENT_VARIABLES.md (NODE_ENV test + replica-set
            note); TROUBLESHOOTING.md #5 (txn-needs-replica-set) + #6 (429 under
            test)
      - [x] Verified 2026-08-21 against the **compiled** server (node dist) + live
            Atlas MongoDB: static gate green (build:shared + typecheck + lint
            --max-warnings=0 + build); 61/61 E2E — cart validate happy/over-qty/
            flagged, COD 201 PENDING + decrement, manual 201 VERIFICATION_PENDING,
            empty/all-invalid 400 (stock untouched), concurrent oversell exactly
            one 201/one 409 (final stock 0), ownership scoping (foreign 404,
            unauth 401), cancel-before-ship restock + re-cancel 409 +
            cancel-after-ship 409 no restock. Temp E2E harness deleted; DB left
            pristine (only the real admin account — no dummy data)
- [x] **Phase 8** - Client Shopping Experience — COMPLETED 2026-08-22
      - [x] client foundation (no auth — all Phase-8 endpoints public):
            lib/http (typed envelope unwrappers), lib/apiError
            (normalizeApiError), lib/queryKeys factory; kept the single
            axios instance + queryClient; App.tsx providers
            (QueryClient -> Toast -> Cart -> router); index.html fonts
            (Inter + Playfair) + favicon/OG to the logo; logo copied to
            client/public/dreamora-logo.png; removed the Phase-1 BootCheck
      - [x] storefront component library (own visual language, shared brand
            tokens; one definition each in components/common/): Button,
            Container, Card, Price (formatPKR + struck compareAtPrice +
            discount %), Badge, QuantityStepper, Input, Select, Skeleton,
            Spinner, EmptyState, Pagination, Drawer, Logo, Toast
      - [x] layout: Navbar (logo, category nav, search, cart badge), Footer,
            FloatingCartButton, WhatsAppButton (only when VITE_WHATSAPP_NUMBER
            set — never a placeholder number), CartDrawer (framer-motion),
            StoreShell (real shell as the router layout route)
      - [x] cart state: CartContext — client-owned useReducer +
            localStorage (dreamora_cart), display snapshot per line, never
            reserves stock; actions addItem/setQty/removeItem/clear
      - [x] hooks: useCategories, useProducts(query), useProduct(slug),
            useShippingQuote(city?), useValidateCart() — mirror the admin
            TanStack pattern (keepPreviousData for lists)
      - [x] pages + routing (layout route + errorElement): Home (real
            categories + newest products, static on-brand hero — no fake
            deals), Shop /shop + /shop/:categorySlug (URL-driven filters ->
            publicProductQuerySchema, pagination, skeletons, empty state),
            ProductDetail /product/:slug (dynamic VariantPicker resolving to
            an active variant, price/stock, sold-out combos disabled/
            annotated), Cart /cart (POST /cart/validate reconciliation:
            price-updated + qty-adjusted + unavailable; subtotal of available
            lines; nothing-purchasable disables checkout), /checkout
            placeholder, NotFound
      - [x] DOCS: CLIENT_APP.md filled (page map + per-page API/flows);
            CHANGELOG + this file + CLAUDE.md §24 updated
      - [x] Verified 2026-08-22: static gate green (build:shared + client
            typecheck + lint --max-warnings=0 + build); full live browser
            E2E against the running server + live Atlas MongoDB on a real
            seeded minimal catalog (Home/Shop/Product/Cart, variant
            resolution, /cart/validate reconciliation incl. nothing-
            purchasable, mobile + desktop, console clean); all seeded test
            data deleted + temp seed script removed (DB holds only the real
            admin account — no dummy data)
- [ ] **Phase 9** - Client Checkout & Customer Account
- [ ] **Phase 10** - Admin Orders & Payments
- [ ] **Phase 11** - Order Tracking & Reviews
- [ ] **Phase 12** - Deals, Hero, Top Bar & Website Management
- [ ] **Phase 13** - Customer Communication (email)
- [ ] **Phase 14** - SEO, Security, Performance & Accessibility
- [ ] **Phase 15** - Testing, Production Hardening & Deployment

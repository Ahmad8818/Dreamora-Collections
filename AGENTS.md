# AGENTS.md — Dreamora Collections Master Development Document

> This file is the single source of truth for architecture, business rules, and
> development status. Read this before touching any part of the codebase.
> Update it at the end of every phase. Never let it go stale.

---

## 1. Project Overview

**Dreamora Collections** is a production eCommerce platform for a Pakistani
home-textile brand (bedsheets, sofa covers, comforters, pillow covers, cushion
covers, and future categories). Market: Pakistan only. Language: English only.

Brand positioning: *Affordable Luxury — Premium Fabric — Pakistani Designs —
Fast Delivery*. The UI must read as a premium home-textile brand, not a
generic marketplace clone.

This is a real, operable business system — not a demo. No dummy products,
fake orders, mock APIs, or hardcoded business data anywhere in the final
build.

---

## 2. Business Requirements Summary

- Guest browsing is allowed. Authentication is required only at checkout.
- Products are fully admin-managed with a **dynamic variant system** (not
  fixed to Size/Color — admin defines variant groups per product).
- Inventory is tracked per sellable variant, re-validated server-side at
  order creation. Cart does not reserve stock.
- Shipping is manual/admin-configured: city-specific charge, else a default
  charge. No courier API integration in v1.
- Payment methods: COD (no verification needed) and manual verification
  (Bank Transfer / Easypaisa / JazzCash) via transaction ID + screenshot,
  verified by admin.
- Order status and payment status are tracked as **two separate fields**.
- Reviews are restricted to verified purchasers, with a non-intrusive
  post-purchase prompt that respects "Don't ask again" per product/purchase.
- Returns/exchanges are handled manually by admin via support contact — no
  automated refund engine.
- Single admin user for v1 (no multi-admin RBAC).

Full functional detail for each domain lives in the matching file under
`DOCS/` (e.g. variant rules → `DOCS/VARIANT_SYSTEM.md`).

---

## 3. Technical Stack (confirmed)

| Layer | Choice |
|---|---|
| Language | **TypeScript everywhere** (server, admin, client, shared) |
| Package manager / repo | **pnpm workspaces** (monorepo, single root) |
| Client | React + Vite + TypeScript + Tailwind CSS + React Router + TanStack Query + Axios + React Hook Form + Zod + Framer Motion + lucide-react |
| Admin | Same stack as client, separate app, real APIs only |
| Server | Node.js + Express + TypeScript + MongoDB + Mongoose + JWT + bcrypt + Zod + Nodemailer + Cloudinary SDK + Helmet + CORS + rate limiting + structured logging (pino) |
| Database | MongoDB (Atlas or self-hosted) |
| Image storage | Cloudinary |
| Email | Nodemailer (SMTP) |
| Caching / queues | **None — Redis is explicitly forbidden.** No Kafka, no microservices, no GraphQL, no Kubernetes. |

Architecture style: **modular monolith**, three deployable apps (`server`,
`admin`, `client`) sharing one internal package (`packages/shared`).

---

## 4. Monorepo / Folder Structure

```text
Dreamora Collections/
│
├── admin/                 # React admin app (Vite + TS)
├── client/                 # React storefront app (Vite + TS)
├── server/                 # Express API (TS)
├── packages/
│   └── shared/              # Shared TS package — see §5
├── DOCS/                   # Technical documentation (see file list below)
├── AGENTS.md                # This file
├── pnpm-workspace.yaml
├── package.json              # Root: workspace-wide scripts only, no app deps
└── .gitignore
```

Each of `server/`, `admin/`, `client/`, and `packages/shared/` has its own
`package.json` — its own `name` (`@dreamora/server`, `@dreamora/admin`,
`@dreamora/client`, `@dreamora/shared`), its own `scripts`, and its own
`dependencies`/`devDependencies`. The root `package.json` never declares
application dependencies; it only wires up convenience scripts (e.g.
`pnpm dev:server` → `pnpm --filter @dreamora/server dev`) via
`pnpm-workspace.yaml`. Package.json contents are filled in properly as each
app is scaffolded (Phase 1 for `server`/`shared`, Phase 5 for `admin`,
Phase 8 for `client`); right now each contains only its identity and a
placeholder script so the workspace resolves correctly.

Internal structure conventions (applied inside `server`, `admin`, `client` as
they are built in later phases):

```text
server/src/
  config/           # env loading, db connection, cloudinary, logger
  models/           # Mongoose schemas
  routes/           # Express routers (thin)
  controllers/      # Request/response glue (thin)
  services/         # Business logic — the real implementation lives here
  validations/       # Zod schemas per domain
  middleware/         # auth, error handler, rate limit, upload
  utils/             # pure helper functions
  jobs/              # scheduled/maintenance tasks (no queue system)
  app.ts / server.ts

admin/src/ and client/src/
  pages/             # route-level components
  components/
    common/          # shared building blocks: Button, Card, Modal, Input,
                       # Badge, Table, Pagination, EmptyState, etc.
                       # ONE definition, imported everywhere — never re-implement
                       # a button or card per page.
    layout/           # Navbar, Footer, Sidebar, AdminShell, StoreShell
    <domain>/          # feature-specific components (ProductCard, VariantPicker...)
  features/ or modules/ # optional grouping by domain if a page grows large
  lib/                # axios instance, query client, helpers
  hooks/               # shared React hooks
  routes/              # router config
  styles/              # Tailwind config, design tokens
```

**Shared-code rule (mandatory):** any logic, type, constant, validation
schema, or UI primitive used in more than one place is written once and
imported — never copy-pasted between pages or between admin/client. See §5.

---

## 5. `packages/shared` — What Lives Here

A single internal TypeScript package consumed by `server`, `admin`, and
`client` via pnpm workspace linking (`"@dreamora/shared": "workspace:*"`).

Contains only things that are genuinely identical across apps:

- **Enums / constants**: `OrderStatus`, `PaymentStatus`, `PaymentMethodType`,
  brand color tokens, pagination defaults, etc.
- **Zod validation schemas**: one schema per domain (product, variant,
  address, order, review, auth...) used for both client-side form validation
  and as the source contract the server validates against, so frontend and
  backend never drift out of sync.
- **TypeScript types/interfaces**: `Product`, `ProductVariant`, `Order`,
  `Address`, `User`, `Review`, API response envelope types, etc.
- **Pure utility functions**: currency formatting (PKR), slugify, date
  formatting, price/discount math — anything with no framework dependency.

Explicitly **not** here: React components (admin and client have different
visual languages), anything with a database/HTTP dependency, anything
Express- or React-specific.

Within `admin/` and `client/` individually, presentational UI primitives
(Button, Card, Modal, Input, Table, Pagination, Badge, StatusPill,
EmptyState, Skeleton/Loader) are each defined once in
`src/components/common/` and imported by every page — this satisfies the
"write once, reuse everywhere" requirement at the UI layer, scoped per app
since admin and storefront have different design systems built on the same
brand tokens from `packages/shared`.

---

## 6. Brand Reference

- Logo: `Dreamora_Collection.png` (supplied), used as-is in Navbar, Footer,
  auth screens, admin branding.
- Colors: Deep Navy `#071A2F`, Champagne Gold `#C9A45C`, Warm Ivory
  `#FAF7F1`, Soft Beige `#F1EBDD`, Charcoal `#222222`, White `#FFFFFF`.
  Balance target: 60% ivory/white, 25% navy, 10% beige, 5% gold (accent only).
- Typography: Headings — Playfair Display or Cormorant Garamond. Body/UI —
  Inter or Manrope. Same pairing used in both admin and client.
- Visual direction: editorial, generous whitespace, refined product cards,
  strong photography, subtle gold accents. Avoid generic AI-app aesthetics
  (gradients, glassmorphism, glow text, inconsistent spacing).
- Reference mockups supplied by the user (client desktop, client mobile,
  admin panel) define the page inventory and general layout expectations
  for later phases — see `DOCS/CLIENT_APP.md` and `DOCS/ADMIN_PANEL.md`
  once written.

---

## 7. Database Architecture (summary — full detail in `DOCS/DATABASE.md`)

Core collections: `User`, `Address`, `Category`, `Product`, `ProductVariant`,
`Deal`, `Order`, `PaymentMethod`, `PaymentVerification`, `ShippingRule`,
`Review`, `HeroSlide`, `AnnouncementBar`.

Key decisions to be documented as they're implemented:
- Variants as a **separate collection** referencing `Product` (not embedded),
  because variants need independent stock/price/SKU and will be queried and
  updated at high frequency during checkout — embedding would force
  whole-document rewrites for a single stock decrement.
- Orders store **line-item snapshots** (name, image, variant, SKU, price,
  weight at time of purchase) — never depend on the live `Product` doc for
  historical order display.
- Order status and payment status are separate fields on `Order`, not a
  combined enum — they change independently and have different owners
  (courier progress vs. finance verification).

---

## 8. Authentication Strategy (summary — full detail in `DOCS/AUTHENTICATION.md`)

- JWT access token (short-lived) + refresh token in an HTTP-only secure
  cookie, rotated on use.
- Passwords hashed with bcrypt.
- Registration requires full name, email, phone, password. Login accepts
  email OR phone + password.
- Disposable/temp-email domains blocked server-side; email uniqueness and
  phone uniqueness enforced at the database (unique index) and validation
  layer.
- Guest checkout flow: browsing, product view, add-to-cart all work without
  an account; auth is required only when the user proceeds to checkout.
- Separate middleware for customer routes vs. the single admin account.

---

## 9. API Strategy (summary — full detail in `DOCS/API_DOCUMENTATION.md`)

REST, versionless v1 namespace under `/api`:
`/api/auth`, `/api/products`, `/api/categories`, `/api/cart`, `/api/orders`,
`/api/addresses`, `/api/customers`, `/api/reviews`, `/api/shipping`,
`/api/payment-methods`, `/api/payment-verifications`, `/api/deals`,
`/api/hero`, `/api/announcement`, `/api/admin/*`.

Layering: `routes → controllers (thin) → services (business logic) → models`.
All money, stock, and status values are recalculated/re-validated server-side
on every write — client-submitted totals are display-only, never trusted.

Consistent response envelope:
```json
{ "success": true, "data": {}, "message": "" }
{ "success": false, "message": "Readable error", "errors": [] }
```

---

## 10. Admin Architecture

Single-user admin (no RBAC in v1). Modules: Dashboard, Products, Categories,
Variants, Inventory, Orders, Payment Verification, Shipping Charges, Payment
Methods, Deals, Hero Management, Top Bar Management, Customers, Reviews,
Settings. Dashboard metrics come from real MongoDB aggregation queries —
never computed or faked in the frontend.

## 11. Client Architecture

Public storefront: Home, Shop/Category, Product, Cart, Checkout (guarded by
auth), My Orders/Tracking, Account, Addresses, Reviews. Guest browsing
through add-to-cart; auth required at checkout. Floating cart button and
fixed WhatsApp support icon present across the storefront.

## 12. Product & Variant Architecture

Products are fully database-driven, category-assigned, admin-managed.
Variants use **admin-defined variant groups** (e.g. Size, Color, Material,
Design — not hardcoded to Size/Color). Each final sellable variant has its
own SKU, price, compare-at price, stock, weight, active flag, and optional
images. Frontend never invents a variant combination — it only selects among
combinations the backend defines and validates.

## 13. Inventory Architecture

Stock is tracked per variant. Cart does not reserve stock. At order creation
the server re-checks variant existence, active status, stock sufficiency,
price validity, and configuration validity before atomically decrementing
stock. Admin dashboard surfaces low-stock (configurable threshold) and
out-of-stock variants.

## 14. Shipping Architecture

Admin sets one **default shipping charge** plus optional **city-specific
overrides**. Resolution order: city-specific rule if one exists for the
customer's city, else the default charge. No courier API in v1; weight is
still stored per variant for future use. Server is the sole authority on the
final shipping amount used in order totals.

## 15. Payment Architecture

Methods: COD, Bank Transfer, Easypaisa, JazzCash — all admin-configured
(account details, QR, instructions, enable/disable, display order). COD
needs no verification (`Payment Status: PENDING` at order creation). The
three manual methods require the customer to submit a transaction/reference
ID **and** a screenshot; the order enters `VERIFICATION_PENDING` until admin
manually verifies or rejects it. No automatic payment verification is ever
implied.

## 16. Order Lifecycle

Order status: `NEW → CONFIRMED → PROCESSING → SHIPPED → OUT_FOR_DELIVERY →
DELIVERED`, or `CANCELLED`. Payment status: `PENDING → VERIFICATION_PENDING →
PAID` or `REJECTED`, tracked independently. Customer cancellation is only
permitted before `SHIPPED`, enforced server-side (not just hidden in the
UI).

## 17. Review Lifecycle

Only customers with a qualifying verified purchase may review a product.
Reviews carry rating, text, and optional images, and display a "Verified
Purchase" badge. A post-purchase review prompt is shown on later visits;
"Don't Ask Me Again" is persisted server-side per purchase/product so the
prompt never repeats for that item.

## 18. Return / Exchange Handling

No automated refund engine. Customer contacts support; admin manually
manages the resolution and may store internal order notes. Documented, never
implied as automatic.

## 19. SEO Strategy

Category and product documents carry SEO title, meta description, slug,
canonical, OG title/description/image. Server generates `sitemap.xml` and
`robots.txt`. Client uses semantic HTML, proper heading hierarchy, image alt
text, clean URLs, and structured product data where applicable.

## 20. Security Strategy

Helmet, strict CORS, request body size limits, file upload MIME/size
validation, input validation and sanitization (Zod everywhere), rate
limiting, bcrypt password hashing, HTTP-only secure cookies for refresh
tokens, JWT validation and authorization checks on every protected route,
Mongo query safety (no raw object injection from request bodies), sanitized
error responses (no stack traces to clients), secrets only in environment
variables, nothing sensitive committed to git.

## 21. Validation Strategy

Zod schemas defined once in `packages/shared` and reused: the client uses
them for form-level UX validation, the server uses the **same schema
definitions** as the authoritative check on every write. This keeps
frontend and backend validation from silently drifting apart.

## 22. File-Upload Strategy

Cloudinary for all image assets (products, categories, hero slides, payment
QR codes, review images). Server validates file type, size, and the
Cloudinary upload result before persisting a URL. No binary image data is
ever stored in MongoDB.

## 23. Email Strategy

Nodemailer, SMTP-based. Transactional events: registration, order placed,
payment verified, order confirmed/shipped/delivered, relevant payment status
changes, review reminders. Templates are kept separate from business logic.
No redundant/duplicate notifications.

## 24. Development Phases & Status

Strict sequential order. Do not skip ahead. A phase is marked `COMPLETED`
only after implementation, integration, testing, verification, and
documentation are all done.

```text
Phase 0  — Project Planning & Documentation        Status: COMPLETED   Completed On: 2026-08-13
Phase 1  — Project Foundation                       Status: COMPLETED   Completed On: 2026-08-14
Phase 2  — Backend Database & Core Architecture      Status: COMPLETED   Completed On: 2026-08-14
Phase 3  — Authentication & User System              Status: COMPLETED   Completed On: 2026-08-15
Phase 4  — Catalog System (backend)                  Status: COMPLETED   Completed On: 2026-08-19
Phase 5  — Admin Catalog Management                  Status: COMPLETED   Completed On: 2026-08-20
Phase 6  — Shipping & Payment Configuration           Status: COMPLETED   Completed On: 2026-08-21
Phase 7  — Cart & Checkout Backend                    Status: COMPLETED   Completed On: 2026-08-21
Phase 8  — Client Shopping Experience                 Status: COMPLETED   Completed On: 2026-08-22
Phase 9  — Client Checkout & Customer Account          Status: [ ] Not Started
Phase 10 — Admin Orders & Payments                    Status: [ ] Not Started
Phase 11 — Order Tracking & Reviews                    Status: [ ] Not Started
Phase 12 — Deals, Hero, Top Bar & Website Management    Status: [ ] Not Started
Phase 13 — Customer Communication (email)               Status: [ ] Not Started
Phase 14 — SEO, Security, Performance & Accessibility    Status: [ ] Not Started
Phase 15 — Testing, Production Hardening & Deployment    Status: [ ] Not Started
```

### Phase 0 — Project Planning & Documentation
**Status: COMPLETED — 2026-08-13**

Created:
- Root folder `Dreamora Collections/` with `admin/`, `client/`, `server/`,
  `packages/shared/`, `DOCS/`
- This file (`AGENTS.md`) with full architecture, business rules, stack
  decisions, phase plan
- `DOCS/` documentation set (see §26)
- `pnpm-workspace.yaml` and root `package.json` (workspace scripts only —
  no app code yet)
- `.gitignore`

Confirmed decisions this phase:
- TypeScript across server, admin, client, and shared package
- pnpm workspaces monorepo
- No Redis / Kafka / GraphQL / microservices / Kubernetes
- Shared logic (types, Zod schemas, constants, pure utils) lives once in
  `packages/shared`; UI primitives live once per app in
  `components/common/`
- Each workspace package (`server`, `admin`, `client`, `packages/shared`)
  has its **own `package.json`** (name, scripts, its own dependency list) —
  the root `package.json` holds only workspace-wide convenience scripts and
  never lists app dependencies itself. This is what pnpm workspaces expects
  and keeps each app's dependency tree independent and installable on its
  own.

Not started yet: any application code, database connection, or API. That
begins in Phase 1.

### Phase 1 — Project Foundation
**Status: COMPLETED — 2026-08-14**

Created:
- **`packages/shared`**: `tsconfig.json`, `eslint.config.js`, and a real
  `src/` — brand color constants, `OrderStatus`/`PaymentStatus`/
  `PaymentMethodType` enums (with the not-cancellable-after-shipped rule
  encoded as data), pagination defaults, the `ApiResponse`/
  `PaginatedResult` types, and two pure utils (`formatPKR`, `slugify`) —
  all exported from a single `src/index.ts` barrel.
- **`server`**: Express + TypeScript foundation — `config/env.ts` (Zod-
  validated env loading, fails fast on boot if misconfigured),
  `config/logger.ts` (pino, pretty in dev / JSON in prod),
  `config/db.ts` (Mongoose connect/disconnect), `utils/ApiError.ts` +
  `utils/asyncHandler.ts`, `middleware/errorHandler.ts` (turns `ApiError`,
  `ZodError`, and unknown errors into the standard response envelope,
  never leaks stack traces in production) + `middleware/notFound.ts`,
  `app.ts` (helmet, strict CORS to client/admin origins only, JSON body
  limit, cookie-parser, pino-http request logging, global rate limit,
  `/health` route, error handlers last), `server.ts` (connects DB, starts
  HTTP server, graceful shutdown on SIGINT/SIGTERM), `.env.example`,
  `eslint.config.js`.
- **`admin`**: Vite + React + TypeScript + Tailwind — configs
  (`vite.config.ts` on port 5174, `tsconfig.json`/`tsconfig.node.json`,
  `tailwind.config.ts` importing brand colors from `packages/shared`,
  `postcss.config.js`), `src/lib/axios.ts` (single API client instance),
  `src/lib/queryClient.ts` (single TanStack Query client), one shared UI
  primitive `components/common/Button.tsx` (variant-based, used instead of
  ad-hoc buttons per page), `components/layout/AdminShell.tsx` (sidebar
  shell placeholder), `pages/BootCheck.tsx` + `routes/AppRouter.tsx` +
  `App.tsx` + `main.tsx` to confirm the app boots and can reach the
  server's `/health` endpoint, `eslint.config.js`, `.env.example`.
- **`client`**: same foundation pattern as `admin` (Vite on port 5173,
  same config shape), its own `components/common/Button.tsx` and
  `components/layout/StoreShell.tsx` (navbar/footer placeholder),
  `pages/BootCheck.tsx`, router, `.env.example` including
  `VITE_WHATSAPP_NUMBER`.
- Root tooling: `.editorconfig`, `.prettierrc.json`, `.prettierignore`;
  root `package.json` expanded with `build:*`, `lint:all`, `typecheck:all`
  convenience scripts (still zero application dependencies at the root).

Architecture/implementation decisions made this phase:
- `packages/shared` is imported by path (`../packages/shared/src/...`) via
  TS path aliases and Tailwind config imports for now; once `pnpm install`
  is run locally, the `workspace:*` protocol resolves
  `@dreamora/shared` to the built package for `server`/`admin`/`client`
  runtime imports — both resolution paths point at the same source.
- Admin and client each keep **their own** `components/common/Button.tsx`
  rather than sharing one React component — the two apps have different
  visual languages (admin dashboard vs. storefront) built on the *same*
  brand tokens from `packages/shared`, per the shared-code rule in §5:
  framework-agnostic code is shared once; presentational UI is shared once
  *per app*, not forced across apps where the design intent differs.
- `ApiError` + centralized `errorHandler` are built now, before any real
  route exists, so every route added from Phase 2 onward already has a
  correct, consistent failure path instead of ad-hoc try/catch per route.
- Env validation (`config/env.ts`) uses Zod and crashes the process on
  invalid/missing vars at boot — deliberately fails loudly in development
  rather than surfacing a confusing runtime error later mid-request.

Verification performed (see `DOCS/TROUBLESHOOTING.md` for the constraint):
this sandbox has no network access, so `pnpm install` / actual boot could
not be executed here. Verified instead: every `package.json`/`tsconfig`
JSON file parses correctly, every `.ts`/`.tsx` file passes a
brace/paren/bracket balance check. **You must run `pnpm install` and the
`dev` scripts locally to do a real boot check** — see the run instructions
delivered alongside this update. Report back anything that fails to
install or boot and it will be fixed immediately, per the error-handling
rule in §71.

Not built yet (intentionally, per phase discipline): no database models,
no real API routes beyond `/health`, no real admin/client pages beyond the
boot-check placeholder, no authentication. That is Phases 2–3 onward.

---

### Phase 2 — Backend Database & Core Architecture
**Status: COMPLETED — 2026-08-14**

Created:
- **15 Mongoose models**, one file each under `server/src/models/`, all
  applying the shared `toJSONPlugin`/`baseSchemaOptions` convention:
  `User`, `Address`, `Category`, `Product`, `ProductVariant`, `Deal`,
  `Order`, `PaymentMethod`, `PaymentVerification`, `ShippingRule`,
  `ShippingSettings`, `Review`, `ReviewPrompt`, `HeroSlide`,
  `AnnouncementBar` — plus a barrel export at `models/index.ts`. Full
  field-by-field rationale in `DOCS/DATABASE.md`.
- `utils/mongooseHelpers.ts` — the shared `toJSONPlugin` (id instead of
  `_id`, no `__v`) and `baseSchemaOptions`, applied by every model instead
  of each one hand-writing its own `toJSON` transform.
- `utils/apiResponse.ts` — `sendSuccess`/`sendCreated` helpers so every
  controller returns the same response shape.
- `utils/paginate.ts` — one shared pagination helper (page/pageSize/sort,
  clamped to `MAX_PAGE_SIZE`) used by every future list endpoint instead
  of each one re-implementing skip/limit/count.
- `middleware/validate.ts` — Zod validation middleware factory; the same
  schemas used here are reusable on the frontend for UX validation
  (AGENTS.md §21).
- `middleware/upload.ts` — Multer in-memory storage with MIME/size
  validation, ready for the Cloudinary upload services built per-domain
  from Phase 4 onward.
- `config/cloudinary.ts` — single configured Cloudinary client.
- `types/express.d.ts` — augments `Request.user` for the auth middleware
  built in Phase 3, so every route from here on is typed correctly.
- `routes/index.ts` — central route aggregator; domain routers mount here
  one per phase, so `app.ts` never needs to change again as routes are
  added.
- `app.ts` updated to use the central router and add
  `express-mongo-sanitize` (strips `$`/`.` operator-injection attempts
  from body/params/query — AGENTS.md §53 Mongo query safety).
- `DOCS/DATABASE.md` filled in with real schema/index/rationale content
  for every model.

Architecture/implementation decisions made this phase:
- `ProductVariant` is a separate collection from `Product` (not embedded)
  — high-frequency atomic stock updates and independent SKU indexing were
  the deciding factors; documented in `DOCS/DATABASE.md`.
- `Order.items[]` and `Order.shippingAddress` are full snapshots, never
  references to live `Product`/`ProductVariant`/`Address` documents — a
  later admin edit or address change must never rewrite a past order.
- `ShippingRule` (per-city) and `ShippingSettings` (store default) are
  two separate small models because they answer two different questions
  and are resolved in a specific fallback order by the Phase 6 service.
- `ReviewPrompt` is its own collection, separate from `Review`, so the
  "Don't Ask Me Again" dismissal has a durable place to live independent
  of whether a review was ever actually submitted.
- Cart intentionally has no model yet — it belongs to Phase 7 alongside
  the checkout validation logic that gives its shape meaning.

Verification performed: every `package.json`/`tsconfig`/config JSON file
parses correctly; every `.ts` file (models, middleware, utils, config,
routes) passes a brace/paren/bracket balance check. Real `pnpm install` +
`mongoose.connect` against a live MongoDB instance still needs to be run
locally (no network access in this build environment) — the models are
ready to be exercised once you run `pnpm install` and set `MONGO_URI`.

Not built yet: no services, no controllers, no actual mounted domain
routes, no auth. That begins in Phase 3.

---

### Phase 3 — Authentication & User System
**Status: COMPLETED — 2026-08-15**

Created:
- **`packages/shared`**: `utils/phone.ts` (Pakistani phone regex +
  `normalizePakistaniPhone`), `validations/auth.validation.ts`
  (`registerSchema`, `loginSchema`, `updateProfileSchema` — the
  authoritative shape shared with the server and reusable later by
  admin/client forms), both exported from the barrel.
- **`server`**: `utils/password.ts` (bcrypt, 12 rounds),
  `utils/disposableEmail.ts` (checks against the bundled
  `disposable-email-domains` package — no network, no API key),
  `utils/jwt.ts` (access + refresh sign/verify),
  `utils/cookies.ts` (HTTP-only signed refresh-token cookie scoped to
  `/api/auth`), `config/mailer.ts` + `services/email.service.ts` +
  `emails/welcome.email.ts` (Nodemailer, skips gracefully if SMTP isn't
  configured, templates kept separate from logic), `services/auth.service.ts`
  (register/login/refresh/logout/profile — the real business logic),
  `controllers/auth.controller.ts` (thin), `middleware/auth.ts`
  (`authenticate` + `authorizeRoles`), `middleware/rateLimiters.ts`
  (`authLimiter`), `routes/auth.route.ts` mounted at `/api/auth` in
  `routes/index.ts`, `scripts/seedAdmin.ts` (creates/updates the single
  admin account from `ADMIN_*` env vars, idempotent).
- `server/.env.example` extended with `ADMIN_EMAIL` / `ADMIN_PASSWORD` /
  `ADMIN_FULL_NAME` / `ADMIN_PHONE` (used only by the seed script).
- `DOCS/AUTHENTICATION.md` and `DOCS/API_DOCUMENTATION.md` filled in with
  full real content for this phase.

Architecture/implementation decisions made this phase:
- Access tokens travel in the JSON body / `Authorization` header (frontend
  keeps them in memory); refresh tokens are the *only* credential in a
  cookie, and that cookie is HTTP-only + signed + `secure` in production +
  scoped to `/api/auth`.
- Token invalidation uses a per-user `refreshTokenVersion` counter instead
  of a per-device session store — deliberately, since Redis is off the
  table (AGENTS.md §4). Documented trade-off: logout currently invalidates
  all of a user's sessions at once, not just the current device. Captured
  as a possible future improvement, not a bug.
- Disposable-email blocking uses the bundled `disposable-email-domains`
  npm package specifically because it needs no network call and no API
  key to manage, per your explicit choice.
- The admin account is created only via `pnpm seed:admin`, never via a
  public endpoint — there is no "register as admin" API surface at all.
- `ADMIN_*` env vars are read directly by the seed script and intentionally
  excluded from the main Zod-validated env schema, since they're not
  needed for normal server boot.

Verification performed: all JSON configs parse; all new `.ts` files pass
manual/structural review (one crude-checker false positive on a file
mixing a regex literal with a template string was hand-verified correct).
Live registration/login/refresh against a running MongoDB + `pnpm install`
still needs to be run locally — no network access in this build
environment.

Not built yet: no catalog, no cart/checkout, no orders. That begins in
Phase 4.

---

### Phase 4 — Catalog System (backend)
**Status: COMPLETED — 2026-08-19**

Created:
- **`packages/shared`**: `validations/catalog.validation.ts` (create/update
  schemas for category, product, variant; `publicProductQuerySchema`/
  `adminProductQuerySchema`/`variantListQuerySchema`; `reorderCategoriesSchema`;
  `idParamSchema`/`slugParamSchema` — variant groups capped at 6, values
  unique per group, `compareAtPrice > price` refine) and `types/catalog.ts`
  (`Category`, `Product`, `ProductVariant`, their input/query types) — the
  authoritative contract reused by server writes and, later, admin forms.
  Both exported from the barrel.
- **`server` upload**: `services/upload.service.ts` (single reusable
  Cloudinary service — folder allowlist
  `products/categories/variants/hero/payment/reviews`, streams the in-memory
  buffer, persists only `secure_url`, fails loudly if `CLOUDINARY_*` is
  unset, best-effort `deleteImage`), `controllers/upload.controller.ts`,
  `routes/admin.upload.route.ts` → `POST /api/admin/uploads/image`.
- **`server` category**: `services/category.service.ts` +
  `controllers/category.controller.ts` + public `routes/category.route.ts`
  (`GET /api/categories`, `GET /api/categories/:slug`) + admin
  `routes/admin.category.route.ts` (list/create/reorder/get/update/delete).
  Public = active only, display-ordered; admin = all. Delete blocked with 409
  while products are still assigned; slug never silently re-slugged on rename.
- **`server` product**: `services/product.service.ts` +
  `controllers/product.controller.ts` + public `routes/product.route.ts`
  (`GET /api/products` with category/price/search/sort filters,
  `GET /api/products/:slug` with embedded active variants + populated
  category) + admin `routes/admin.product.route.ts`. Category existence
  validated on write; delete cascades to variants; `startingPrice` starts
  null and is a denormalized cache.
- **`server` variant**: `services/variant.service.ts` +
  `controllers/variant.controller.ts` + admin `routes/admin.variant.route.ts`
  (product-scoped list, create, update, delete). Dynamic variant-group
  validation + canonical-casing normalization, order-independent combination
  uniqueness (409), auto SKU generation, `compareAtPrice > price` invariant
  re-checked on merged update state, and `recomputeProductStartingPrice` on
  every create/update/delete.
- `utils/uniqueSlug.ts` (`generateUniqueSlug` — appends a numeric suffix
  until the slug is free) and `utils/serialize.ts` (see bug #2 below).
- `routes/index.ts` updated: public `/categories` + `/products` mounted; the
  **entire `/api/admin` namespace guarded once** by `authenticate` +
  `authorizeRoles('admin')`, so `/admin/categories`, `/admin/products`,
  `/admin/variants`, `/admin/uploads` never repeat the guard.
- Docs: `DOCS/PRODUCT_SYSTEM.md`, `DOCS/VARIANT_SYSTEM.md`,
  `DOCS/INVENTORY.md` filled in; `DOCS/API_DOCUMENTATION.md` catalog section
  added; `DOCS/TROUBLESHOOTING.md` populated with the two bugs + the
  tsx-vs-Node lesson.

Architecture/implementation decisions made this phase:
- Variant `attributes` are validated against the owning product's *current*
  `variantGroups` at write time and stored in the product's canonical casing;
  changing `variantGroups` is deliberately **not** retroactive to existing
  variants (a bulk rewrite would be surprising/lossy).
- `startingPrice` is a denormalized cache of the lowest **active** variant
  price (or null), recomputed on every variant change — listing pages never
  join every variant. Variant docs stay the source of truth.
- Deleting a category with assigned products is refused (409) rather than
  orphaning them; deleting a product cascades to its variants but never
  touches historical orders (which hold snapshots).
- The `/api/admin` guard lives in one place (`routes/index.ts`), not repeated
  per route — one place to get authorization right.

Verification performed — **the first real run of the compiled server against
a live MongoDB** (the local check Phases 1–3 had explicitly deferred):
`typecheck:all` 4/4, `lint:all` 4/4, `build:server` clean; admin seed +
login work; a 29-check end-to-end script (category/product/variant CRUD, all
dynamic-variant rule guards, startingPrice recompute on create *and* delete,
public reads, admin auth guard, cascade cleanup) passes **29/29**; raw wire
JSON confirmed free of `_id`/`__v`; dev DB left clean. Two production-only
bugs were found and fixed (both green under typecheck/build/lint and
`pnpm dev`, both broken only on the compiled path):
- **Bug 1 — production boot crash (`ERR_IMPORT_ATTRIBUTE_MISSING`):**
  `disposable-email-domains` (a JSON `main`) needs `with { type: 'json' }`
  under pure Node ESM; `tsx`/esbuild had hidden it. Fixed in
  `utils/disposableEmail.ts`.
- **Bug 2 — API contract drift (`_id`/`__v` on reads vs `id` on writes):**
  `.lean()` read paths bypass the model's `toJSON` transform. Added
  `utils/serialize.ts` and applied it at the single `sendSuccess` choke point
  so every response — list, detail, write, populated ref, embedded subdoc —
  emits `{ id }`.

Not built yet (per phase discipline): the admin catalog **UI** is Phase 5,
the storefront that reads these endpoints is Phase 8, and cart/checkout/order
creation (with order-time stock re-validation + atomic decrement) is Phase 7.

---

### Phase 5 — Admin Catalog Management (UI)
**Status: COMPLETED — 2026-08-20**

Built the real admin app on top of the Phase 4 catalog API (the admin was
previously just the Phase 1 scaffold). Layout decision confirmed with the user:
a clean, on-brand navy-sidebar + topbar + content shell now, refined against
the original mockup later; the sidebar shows the **full** documented module
list with Phase-5 modules active and all later modules visible but disabled
("Soon").

Created:
- **Auth / session** (`admin/src/features/auth/AuthContext.tsx`,
  `pages/Login.tsx`, `routes/RequireAdmin.tsx`, `lib/{axios,authToken,http}.ts`):
  in-memory access token (never persisted to storage), the httpOnly signed
  refresh cookie sent automatically via `withCredentials`, an axios request
  interceptor attaching `Bearer`, a response interceptor doing **single-flight**
  `401 → POST /auth/refresh → retry`, a silent refresh on app mount (splash
  while pending) so a reload keeps the session, and logout. The login endpoint
  is shared with customers, so the admin app adds a client-side
  `role === 'admin'` gate — but the **server remains the authority**: the whole
  `/api/admin` namespace is already guarded by `authenticate` +
  `authorizeRoles('admin')` (Phase 4).
- **App shell** (`components/layout/{AdminShell,Sidebar,Topbar}.tsx`): navy
  sidebar with gold wordmark, `lucide-react` icons, `NavLink` active states,
  the full module list (Dashboard/Categories/Products active; Orders, Payments,
  Shipping, Deals, Hero, Top Bar, Customers, Reviews, Settings shown as muted
  "Soon"), topbar with admin name + logout, responsive `framer-motion` drawer
  under `md`.
- **Shared component library** (`components/common/`, one definition each,
  imported everywhere per §5): Button, Input, Textarea, Select, FormField,
  Card, PageHeader, Table, Pagination, StatusPill, EmptyState, Spinner,
  Skeleton, Modal, ConfirmDialog, TagInput, ImageUploader, and a Toast system
  (`ToastProvider` + `useToast`, no third-party lib).
- **API layer** (`lib/{queryKeys,apiError}.ts`, `hooks/use*Api.ts`): central
  query-key factory, `normalizeApiError` (server envelope → display message +
  field errors for slug/SKU 409s), typed http helpers, and TanStack Query hooks
  for categories, products, variants, and image upload — all typed with the
  shared `@dreamora/shared` types/inputs.
- **Categories module**: table + up/down reorder (`reorderCategoriesSchema`,
  no drag-drop dependency) + modal CRUD form (shared Zod schemas); the
  delete-409 ("products still assigned") surfaced verbatim.
- **Products module**: list with server-side search/category/status/sort
  filters + pagination (`keepPreviousData`), and a create/edit page with a
  VariantGroups editor (max 6 groups), multi-image upload, and SEO fields;
  create → navigate to edit so variants can be added; slug 409 mapped onto the
  field.
- **Variants** (inside the product editor): dynamic per-group attribute selects
  driven by the product's `variantGroups`; price/compareAtPrice/stock/
  lowStockThreshold/weight/SKU/images; duplicate-combination 409 + bad-attribute
  400 surfaced cleanly; low/out-of-stock pills; every write invalidates the
  product so the server-recomputed `startingPrice` refreshes.
- **Dashboard**: honest minimal landing — real category/product counts + quick
  links, **no fabricated** order/revenue metrics (those come with the real
  aggregation queries in later phases).
- Deps/config: added `@hookform/resolvers`, loaded brand fonts (Playfair
  Display + Inter) in `admin/index.html`, mounted `QueryClientProvider` + Auth +
  Toast providers, removed the Phase-1 `BootCheck` route.
- Docs: `DOCS/ADMIN_PANEL.md` filled in (module map + per-screen API + auth
  flow); `DOCS/CHANGELOG.md` + `DOCS/DEVELOPMENT_PHASES.md` updated.

Architecture/implementation decisions made this phase:
- Access token lives **only in memory**; the refresh token is the only
  credential in a cookie. A page reload intentionally relies on a silent
  refresh to restore the session rather than persisting a token anywhere
  readable by JS.
- The customer-shared login endpoint means the admin app must gate on role
  client-side for UX, but that gate is **never** the security boundary — the
  server enforces `admin` on every `/api/admin` route regardless.
- Reorder uses explicit up/down buttons posting `[{id,sortOrder}]` rather than
  adding a drag-and-drop library — fewer dependencies, and it matches the
  existing `reorderCategoriesSchema` exactly.
- Variant mutations invalidate the product and product-list query keys (not
  just the variant list) because `startingPrice` is recomputed server-side from
  active variants — otherwise the list would show a stale price.

Verification performed — the static gate (mirroring the Phase 4 lesson that a
passing dev server ≠ a passing build) is green: `build:shared`, admin
`typecheck`, `lint` (`--max-warnings=0`), and `build` (`tsc --noEmit` +
`vite build`) all clean on 2026-08-20. Full **live E2E through the UI** against
the compiled server + live MongoDB passed: admin login with the customer being
rejected at the client gate, mid-session reload keeping the session via silent
refresh, logout; category CRUD + reorder + the delete-409 guard; product create
with two variant groups + image upload + list filter/search/sort/paginate;
variant create with dynamic attribute selects, duplicate-combination 409,
low-stock pill, and server-side `startingPrice` recompute. After E2E the real
admin password was restored via `pnpm --filter @dreamora/server seed:admin`
(verified with an API login) and **all test data was removed** from the DB —
the catalog is empty and only the real admin account remains (no dummy data,
per §1). One non-blocking note: the admin production JS bundle is ~575 kB (one
chunk > 500 kB); Vite's code-splitting advisory is deferred to Phase 14.

Not built yet (per phase discipline): shipping/payment **configuration**
(Phase 6), cart/checkout/order creation (Phase 7), the storefront (Phase 8),
and the admin Orders/Payments/Shipping/Deals/Hero/Reviews modules + real
dashboard metrics (Phases 6, 10–13).

---

### Phase 6 — Shipping & Payment Configuration
**Status: COMPLETED — 2026-08-21**

Full-stack (backend + admin UI). Configures *how much shipping costs* and
*which payment methods exist* — it does not yet apply either to an order
(that is checkout, Phase 7) or run the manual payment-verification flow (that
is Phase 10).

Created:
- **`packages/shared`**: `validations/shipping.validation.ts`
  (`updateShippingSettingsSchema`, `create/updateShippingRuleSchema`,
  `shippingQuoteQuerySchema` — `city` trimmed + lowercased so lookups are
  case-insensitive without a collation, `charge` bounded `0…1,000,000`) and
  `types/shipping.ts` (`ShippingSettings`, `ShippingRule`, `ShippingQuote`);
  `validations/payment.validation.ts` (`create/updatePaymentMethodSchema`,
  `reorderPaymentMethodsSchema`, plus the exported `manualMethodIsPayable`
  refine + `PAYABLE_MESSAGE`) and `types/payment.ts` (`PaymentMethod`) — one
  authoritative contract reused by the server writes and the admin forms.
- **`server` shipping**: `services/shipping.service.ts` +
  `controllers/shipping.controller.ts` + public `routes/shipping.route.ts`
  (`GET /api/shipping/quote?city=`) + admin `routes/admin.shipping.route.ts`
  (`GET/PATCH /settings`, `GET/POST /rules`, `PATCH/DELETE /rules/:id`).
  `ShippingSettings` is a **singleton** (upserted via `findOneAndUpdate({}, …,
  { upsert: true })`, created with the `Rs. 200` model default on first read);
  per-city `ShippingRule` has a unique `city` index and CRUD (409 on
  create/rename collision, 404 on missing). `resolveShippingCharge(city?)` is
  the **sole authority**: an active city rule wins, else the store default (a
  paused rule falls back), returning `{ city, charge, isDefault }`.
- **`server` payments**: `services/paymentMethod.service.ts` +
  `controllers/paymentMethod.controller.ts` + public
  `routes/paymentMethod.route.ts` (`GET /api/payment-methods`, active only) +
  admin `routes/admin.paymentMethod.route.ts` (`GET/POST /`,
  `PATCH /reorder` declared **before** `/:id`, `GET/PATCH/DELETE /:id`).
  **One config per type** (409 on duplicate); `type` is create-only and
  **immutable** (absent from the update schema); manual methods must carry ≥1
  payable detail, re-checked against the **merged** document on update (400).
- `routes/index.ts`: `/shipping` + `/payment-methods` mounted public; the
  admin routers added under the single existing `/api/admin` guard.
- **`admin`**: `features/shipping/ShippingPage.tsx` (+ `ShippingRuleForm`) at
  `/shipping` — a dirty-gated default-charge form (re-baselined via RHF
  `reset(values)` after save) and a city-rules table with modal CRUD +
  `ConfirmDialog`; `features/payments/PaymentMethodsPage.tsx` (+ form) at
  `/payment-methods` — per-method cards, a new-method type select restricted
  to not-yet-configured types (disabled with a note when all four exist), a
  manual-only account fieldset behind the shared payable refine, read-only
  immutable type on edit, up/down reorder with boundary disables, and QR
  upload to Cloudinary folder `payment`; both wired into the sidebar and
  router (behind `RequireAdmin`), with TanStack Query hooks in
  `hooks/useShippingApi.ts` and `hooks/usePaymentMethodsApi.ts`.

Architecture/implementation decisions made this phase:
- **One payment method per type in v1** — a second method of an existing type
  is refused (409); the admin edits the existing one instead. `type` defines
  the method's verification semantics, so it is immutable after creation.
- The **manual-payable rule lives once** in `packages/shared`
  (`manualMethodIsPayable`) and is enforced in three places from that single
  definition: the admin form, the create schema, and the service on update
  (against the merged doc, since a PATCH may omit fields it doesn't touch).
- **No free-shipping threshold** — the whole model is one default plus
  per-city overrides. `weightKg` stays stored per variant for a future
  courier API but is unused in the v1 charge.
- The server is the **sole authority** on the shipping amount; the public
  `/shipping/quote` is display-only and checkout will recompute it in Phase 7
  (client-submitted totals are never trusted — AGENTS.md §14).

Verification performed: the static gate is green — `build:shared`, admin
`typecheck`, `lint` (`--max-warnings=0`), and `build` (`tsc --noEmit` +
`vite build`) all clean on 2026-08-21. Full **live E2E through the UI** against
the compiled server + live MongoDB passed: shipping settings load, the
singleton PATCH round-trip, city-rule create + duplicate-city 409 (toast) +
edit + delete; payment-method create for COD (no payable fields) and a manual
method, the payable-refine blocking an empty manual submit, the type select
filtering out configured types (and the "all four configured" disable), reorder
with boundary disables, the immutable-type edit, and delete. A minor admin bug
found during E2E was fixed: the default-charge Save button stayed enabled after
a save because RHF `isDirty` compared against a stale mount-time baseline —
resolved by calling `reset(values)` after the mutation. **All E2E test data and
the temporary credential-bridge files were removed** — no dummy data left
behind (§1).

Not built yet (per phase discipline): cart/checkout/order creation that
consumes the shipping quote (Phase 7), the storefront that reads these
endpoints (Phase 8), and the manual payment-**verification** flow — transaction
ID + screenshot, admin verify/reject — which is Phase 10.

---

### Phase 7 — Cart & Checkout Backend
**Status: COMPLETED — 2026-08-21**

Server-only. Builds the step that turns a browsing session into an order: a
server-authoritative cart-pricing endpoint and full order creation with
atomic stock decrement, plus customer order read + self-cancel. The `Order`
model (Phase 2) is snapshot-based; this phase *populates* it. There is
deliberately **no Cart model** — the cart is stateless and client-owned.

Created:
- **`packages/shared`**: `utils/money.ts` (pure whole-PKR integer math —
  `computeLineTotal`, `computeSubtotal`, `computeOrderTotal` =
  `max(0, subtotal + shippingCharge − discountAmount)` — the same functions the
  storefront reuses for display, so client/server math never drifts);
  `validations/cart.validation.ts` (`cartLineSchema` — `quantity` int `1…99`;
  `validateCartSchema` — `items` `1…50`, optional `city`);
  `validations/order.validation.ts` (`shippingAddressInputSchema` — Pakistani
  phone `.refine`+normalize, mirrors the Order snapshot fields exactly;
  `createOrderSchema`; `orderListQuerySchema`; `cancelOrderSchema`);
  `types/order.ts` (`Order`, `OrderItem`, `ShippingAddressSnapshot`,
  `OrderStatusHistoryEntry`, and the cart-validate response types
  `ValidatedCart`/`ValidatedCartLine`/`CartLineIssue`) — all re-exported from the
  barrel. The authoritative contract reused by the server and, later, the
  storefront.
- **`server` cart**: `services/cart.service.ts` (`validateCart` — stateless,
  re-prices every line from the DB, merges duplicate lines, flags problems
  **per line** (`available`, `quantityAdjusted`, `issue`:
  `unavailable`/`out_of_stock`/`limited_stock`/`null`) instead of `400`ing,
  never reserves stock; returns `subtotal` of **available** lines only, a live
  shipping quote, `estimatedTotal`, `hasUnavailableItems`/`hasAdjustments`) +
  `controllers/cart.controller.ts` + `routes/cart.route.ts` →
  `POST /api/cart/validate` (**public, guest-accessible**).
- **`server` orders**: `services/order.service.ts` +
  `controllers/order.controller.ts` (thin) + `routes/order.route.ts`
  (`POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id`,
  `POST /api/orders/:id/cancel`) — every route `authenticate` +
  `authorizeRoles('customer')` (auth required only at checkout, §2/§8). All
  reads/cancels are **ownership-scoped** (a foreign order id → `404`, never leaks
  existence).
- `middleware/rateLimiters.ts`: added `checkoutLimiter` (10/min, applied inline
  on `POST /orders`) — disabled under `NODE_ENV=test` (`skip`) so the E2E suite
  is deterministic and re-runnable.
- `routes/index.ts`: `/cart` + `/orders` mounted in the **public** block (not
  under the `/api/admin` guard).
- Docs: `DOCS/ORDERS.md` written full; `DOCS/INVENTORY.md` §3 flipped to
  implemented (+ restock-on-cancel + code path); `DOCS/API_DOCUMENTATION.md`
  Cart & Checkout section added + "Not yet built" trimmed;
  `DOCS/ENVIRONMENT_VARIABLES.md` (`NODE_ENV` now includes `test`; replica-set
  requirement note on `MONGO_URI`); `DOCS/TROUBLESHOOTING.md` #5 (transactions
  need a replica set) + #6 (checkout `429` under test).

Architecture/implementation decisions made this phase:
- **Stateless cart, no Cart collection.** The client owns the cart
  (localStorage) for guests and logged-in users alike; `POST /cart/validate` is
  a pure re-pricing/availability function that stores nothing and reserves
  nothing (§2, §13). The server price is simply authoritative — no server-side
  "price changed" flag; the client compares the returned `unitPrice` to its
  cached price.
- **Checkout takes `paymentMethodId`, not a raw type string** — the service
  looks it up (`404` missing / `400` inactive) and snapshots `method.type`, so
  the client can't invent a method or its verification semantics.
- **Atomic decrement inside one transaction** with a guarded conditional update
  (`updateOne({ _id, stock: { $gte: qty } }, { $inc: { stock: -qty } }, { session })`):
  a losing concurrent order sees `modifiedCount !== 1` → throws `409` → the whole
  transaction rolls back, so oversell is impossible and nothing is
  half-decremented. **No compensating-rollback fallback** — they run Atlas (a
  replica set), so the requirement is documented rather than engineered around.
- **Restock on customer cancel is in scope** — cancelling before `SHIPPED`
  re-increments each line (`$inc: +qty`), the exact inverse of the creation
  decrement, inside a transaction; cancel after `SHIPPED` is refused (`409`) and
  touches no stock (§16, enforced server-side).
- **Inline shipping address** snapshotted onto the order (saved-address CRUD is
  Phase 9). **No discount engine** — `discountAmount` stays `0` (deals are
  Phase 12). Duplicate variant lines are merged before validation.

Verification performed — the static gate is green
(`build:shared` → server `typecheck` → `lint --max-warnings=0` → `build`, all
clean on 2026-08-21). Full **live E2E against the compiled server**
(`node dist/server.js`, not `tsx`) + live Atlas MongoDB (transactions available)
passed **61/61 ("ALL GREEN")**: cart validate happy path / over-quantity
adjustment / inactive-and-zero-stock flagged (not a `400`); COD → `201`
`PENDING` + stock decremented; manual method → `201` `VERIFICATION_PENDING` +
decremented; empty / all-invalid cart → `400` with stock untouched; concurrent
oversell of the last unit → exactly one `201` and one `409` with final stock `0`
(never negative); ownership scoping (a second customer gets `404` for the
first's order and sees none in their list; unauthenticated → `401`);
cancel-before-ship → `200` + restock, re-cancel → `409`, and (after flipping an
order to `SHIPPED` directly in the DB) cancel-after-ship → `409` with no
restock. The temporary E2E harness was deleted after the run, the final
committed codebase re-verified green (`dist/scripts` holds only `seedAdmin.js`),
and the **DB left pristine** — only the real admin account remains, no dummy
data (§1).

Not built yet (per phase discipline): the storefront/cart UI (Phase 8), checkout
UI + customer account + saved addresses (Phase 9), admin order management + the
manual payment verify/reject flow (Phase 10), the tracking-timeline UI + reviews
(Phase 11), deals/coupons affecting totals (Phase 12), and order emails
(Phase 13).

---

### Phase 8 — Client Shopping Experience
**Status: COMPLETED — 2026-08-22**

Built the real customer storefront on top of the Phase 4/6/7 public API (the
`client/` app was previously only the Phase-1 scaffold: one `Button`, a
placeholder `StoreShell`, a `BootCheck` page, the axios + query-client
singletons). Phase 8 ends at the cart with a "Proceed to Checkout" CTA;
login/register, checkout, orders, account, and saved addresses are Phase 9. It
is a **client-only** phase — no `packages/shared` changes and no new
dependencies were needed (every type/util/schema already existed).

Created:
- **Foundation** (`client/src/lib/`, providers, config): `lib/http.ts` (typed
  envelope unwrappers `apiGet<T>`/`apiPost<T>` returning `res.data.data`),
  `lib/apiError.ts` (`normalizeApiError` → display message + field errors),
  `lib/queryKeys.ts` (central factory: `categories`, `category(slug)`,
  `products(query)`, `product(slug)`, `shippingQuote(city)`). Kept the single
  existing `lib/axios.ts` (`withCredentials`) + `lib/queryClient.ts` — no
  second axios instance. `App.tsx` wraps the router with `QueryClientProvider`
  → `ToastProvider` → `CartProvider`. `index.html` gained the brand fonts
  (Inter + Playfair Display) and favicon/OG pointed at the logo; the committed
  `Dreamora Collection.png` was copied to `client/public/dreamora-logo.png`
  (URL-safe name). The Phase-1 `BootCheck` route was removed. **No auth layer**
  — every Phase-8 endpoint is public, so the 401-refresh interceptor +
  `AuthContext` are deferred to Phase 9.
- **Storefront component library** (`components/common/`, one definition each,
  imported everywhere — storefront visual language, shared brand tokens):
  Button, Container, Card, Price (`formatPKR` + struck `compareAtPrice` +
  computed discount %), Badge (Sale / Low stock / Sold out — from real data),
  QuantityStepper (bounded by stock), Input, Select, Skeleton, Spinner,
  EmptyState, Pagination (over `PaginatedResult`), Drawer (framer-motion),
  Logo, and a Toast system (`ToastProvider` + `useToast`, no third-party lib).
- **Layout** (`components/layout/`): Navbar (logo → `/`, category nav from
  `useCategories`, a search box → `/shop?search=`, a cart button with a live
  item-count badge; responsive hamburger under `md`), Footer, FloatingCartButton,
  WhatsAppButton (rendered **only** when `VITE_WHATSAPP_NUMBER` is configured —
  never a hardcoded placeholder number), CartDrawer (framer-motion mini-cart),
  and StoreShell (the real shell used as the router layout route).
- **Cart state** (`features/cart/CartContext.tsx`): client-owned `useReducer` +
  **localStorage** (key `dreamora_cart`) for guests and logged-in users alike;
  never reserves stock (Phase 7 decision). Each line stores `variantId` +
  `quantity` + a display snapshot (`productSlug`, `productName`, `image`,
  `attributes`, `sku`, cached `unitPrice`) so the badge/mini-cart render with
  no round-trip. Actions `addItem`/`setQty`/`removeItem`/`clear`; selectors
  `items`/`itemCount`/cached `subtotal` (display-only).
- **Hooks** (`hooks/`): `useCategories`, `useProducts(query)`, `useProduct(slug)`,
  `useShippingQuote(city?)` (all `useQuery`, `keepPreviousData` for lists), and
  `useValidateCart()` (`useMutation` → `POST /cart/validate`).
- **Pages + routing** (`AppRouter.tsx` as a layout route with `errorElement`):
  Home (real categories + newest products, a static on-brand hero — no
  fabricated deals; the hero/announcement/deals backends are Phase 12); Shop at
  `/shop` and `/shop/:categorySlug` (URL-search-param filters mapped to
  `publicProductQuerySchema`: category/search/minPrice/maxPrice/sort/page, with
  Pagination, loading Skeletons, and an EmptyState); ProductDetail at
  `/product/:slug` (breadcrumb, gallery, Price, the dynamic VariantPicker,
  QuantityStepper bounded by stock, Add-to-Cart, and the description / fabric /
  what's-included / care sections); Cart at `/cart`; a `/checkout` placeholder;
  and NotFound. Feature components in `components/product/`: ProductCard,
  ProductGrid, ProductGallery, VariantPicker, ProductFilters.

Architecture/implementation decisions made this phase:
- **Server stays the sole authority on money and stock.** The client caches a
  display snapshot (cart line prices, `startingPrice`) for instant render, but
  every money/stock decision on the Cart page comes from `POST /cart/validate` —
  the page surfaces the server's per-line verdict (price-updated by comparing
  the cached `unitPrice` to the returned one, `quantityAdjusted`, and
  `unavailable`), counts the subtotal from **available lines only**, and
  **disables** "Proceed to Checkout" when nothing is purchasable. Client values
  are display-only (§9/§13/§14).
- **Dynamic variant resolution never invents a combination** (§12): the
  ProductDetail page renders one selector per admin-defined `variantGroups[]`
  and resolves the selection to a matching **active** `variants[]` entry by
  comparing `attributes`. Combinations that don't exist are disabled;
  combinations that exist but are out of stock are annotated "(sold out)"; a
  single-variant product auto-selects. The frontend only ever selects among the
  backend-defined, backend-validated variants.
- **Storefront components are not shared with admin** (§5): the two apps have
  different visual languages, so the storefront defines its own
  `components/common/` primitives on the *same* brand tokens from
  `@dreamora/shared` — framework-agnostic code (types, utils, schemas) is
  shared once; presentational UI is shared once *per app*.
- **No fabricated data on Home.** With the dynamic hero/announcement/deals
  backends not built until Phase 12, the hero is static on-brand brand-promise
  content — not a fake deal or dummy product (§1). Home renders only real
  categories/products from the API.
- **The `/checkout` CTA routes to an honest placeholder** rather than a dead
  link, since the real checkout (auth + address + payment) is Phase 9.

Verification performed: the static gate is green — `build:shared`, client
`typecheck`, `lint` (`--max-warnings=0`), and `build` (`tsc --noEmit` +
`vite build`) all clean on 2026-08-22. Full **live browser E2E** (preview
tools) against the running server + live Atlas MongoDB on a **real** minimal
seeded catalog (admin password read from `server/.env`, never on the command
line): Home (real categories + products; logo/nav/footer + floating cart +
WhatsApp present); Shop (category filter, search, sort, price range, pagination,
and the empty state all driving the API — confirmed via `preview_network`);
Product (the variant picker resolving to the correct active variant with
price/stock updates, sold-out combos annotated, a struck `compareAtPrice` with
a −18% badge, "Only 8 left"); Cart (`/cart/validate` reconciliation showing a
price change + a quantity adjustment + an unavailable line at once, correct
subtotal/shipping/estimated total, and the nothing-purchasable guard disabling
checkout); the `/checkout` placeholder + NotFound; mobile (375px, no horizontal
overflow) + desktop; console clean throughout. **All seeded test data was
deleted afterward** (3 products + their variants, 2 categories) and the
temporary seeding script was removed — the DB holds only the real admin account
(no dummy data, §1).

Not built yet (per phase discipline): login/register UI + customer `AuthContext`
+ 401-refresh interceptors, the checkout flow, My Orders/tracking, account, and
saved addresses (Phase 9); admin order management + the manual payment
verify/reject flow (Phase 10); reviews (Phase 11); dynamic hero/announcement
bar/deals + real dashboard metrics (Phase 12); order emails (Phase 13); and
SEO/perf/a11y hardening + bundle code-splitting (Phase 14).

---

## 25. Known Limitations (v1)

- No courier API integration — shipping is manually priced by city/default.
- No automated payment gateway — manual verification only.
- No automated refunds — handled manually via support.
- Single admin account — no roles/permissions system.
- English only, Pakistan market only.

## 26. Documentation Index (`DOCS/`)

| File | Purpose |
|---|---|
| `PROJECT_STRUCTURE.md` | Folder-by-folder map of the monorepo |
| `DEVELOPMENT_PHASES.md` | Phase checklist mirrored from §24, with task-level detail |
| `DATABASE.md` | Schemas, indexes, relationships, rationale |
| `API_DOCUMENTATION.md` | Every endpoint, method, auth requirement, payload |
| `AUTHENTICATION.md` | JWT/refresh flow, disposable-email rule, password rules |
| `PRODUCT_SYSTEM.md` | Product model, category system, SEO fields |
| `VARIANT_SYSTEM.md` | Dynamic variant groups, sellable-variant rules |
| `INVENTORY.md` | Stock rules, low-stock threshold, order-time re-validation |
| `SHIPPING.md` | City-rule vs default-charge resolution |
| `PAYMENTS.md` | Payment methods, manual verification flow |
| `ORDERS.md` | Order/payment status machines, cancellation rule |
| `REVIEWS.md` | Verified-purchase rule, prompt/"don't ask again" persistence |
| `ADMIN_PANEL.md` | Admin module map, dashboard metrics |
| `CLIENT_APP.md` | Storefront page map, UX flows |
| `SEO.md` | Metadata fields, sitemap/robots strategy |
| `SECURITY.md` | Full security checklist and where each control lives |
| `ENVIRONMENT_VARIABLES.md` | Every env var, what it's for, which app uses it |
| `DEPLOYMENT.md` | Build/deploy steps per app |
| `TROUBLESHOOTING.md` | Common errors and fixes, growing over time |
| `CHANGELOG.md` | Dated log of what changed, phase by phase |
| `FUTURE_UPDATES.md` | Deferred ideas (multi-admin, courier API, gateway, etc.) |

Each file is created in Phase 0 with its structure and known Phase-0-level
content; domain detail is filled in as the corresponding phase is built —
never left permanently empty, and never allowed to go stale relative to the
code.

## 27. Maintenance Instructions

Before changing any existing feature: read this file, then the relevant
`DOCS/*.md`, locate the backend API → service → model, then the admin/client
consumers, assess dependencies, make the smallest correct change, update
docs and `CHANGELOG.md`. Do not rewrite unrelated files. Do not mark a phase
or feature complete until it is actually implemented and verified.

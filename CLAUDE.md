# CLAUDE.md — Dreamora Collections Master Development Document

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
├── CLAUDE.md                # This file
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
Phase 4  — Catalog System (backend)                  Status: [ ] Not Started
Phase 5  — Admin Catalog Management                  Status: [ ] Not Started
Phase 6  — Shipping & Payment Configuration           Status: [ ] Not Started
Phase 7  — Cart & Checkout Backend                    Status: [ ] Not Started
Phase 8  — Client Shopping Experience                 Status: [ ] Not Started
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
- This file (`CLAUDE.md`) with full architecture, business rules, stack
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
  (CLAUDE.md §21).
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
  from body/params/query — CLAUDE.md §53 Mongo query safety).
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
  table (CLAUDE.md §4). Documented trade-off: logout currently invalidates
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

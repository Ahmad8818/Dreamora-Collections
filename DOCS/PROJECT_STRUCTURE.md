# Project Structure

## Root

```text
Dreamora Collections/
├── admin/            React admin app (Vite + TS)
├── client/            React storefront app (Vite + TS)
├── server/            Express API (TS)
├── packages/
│   └── shared/          Shared types, Zod schemas, constants, pure utils
├── DOCS/               This documentation set
├── CLAUDE.md            Master architecture/status document
├── pnpm-workspace.yaml
├── package.json          Root: workspace-wide convenience scripts only
└── .gitignore
```

Each package has its own `package.json` — `server/package.json`,
`admin/package.json`, `client/package.json`, `packages/shared/package.json`
— with its own `name` (`@dreamora/server`, `@dreamora/admin`,
`@dreamora/client`, `@dreamora/shared`), scripts, and dependencies. The root
`package.json` intentionally holds no application dependencies; it only
exposes shortcuts like `pnpm dev:server` that delegate to the right package
via `pnpm --filter`.

## `server/src/` (populated starting Phase 1–2)

```text
config/       env loading, db connection, cloudinary client, logger setup
models/       Mongoose schemas (User, Address, Category, Product,
               ProductVariant, Deal, Order, PaymentMethod,
               PaymentVerification, ShippingRule, Review, HeroSlide,
               AnnouncementBar)
routes/       Express routers — thin, map path -> controller only
controllers/  Request/response glue — parse input, call service, shape output
services/     Business logic — the actual implementation
validations/   Zod schemas per domain (re-exported from packages/shared
               where the schema is also needed on the frontend)
middleware/    auth (JWT verify), admin-guard, error handler, rate limiter,
               file upload (multer + Cloudinary), request logger
utils/         pure helpers: slugify, currency format, pagination, etc.
jobs/          scheduled/maintenance tasks — no queue system, no Redis
app.ts         Express app assembly (middleware, routes, error handler)
server.ts      entrypoint — connects DB, starts HTTP server
```

## `admin/src/` and `client/src/` (populated starting Phase 5 / Phase 8)

```text
pages/         route-level components
components/
  common/       shared building blocks used across many pages: Button,
                 Card, Modal, Input, Select, Table, Pagination, Badge,
                 StatusPill, EmptyState, Loader/Skeleton, Toast
  layout/        Navbar, Footer, Sidebar, AdminShell, StoreShell
  <domain>/       feature-specific components, e.g. ProductCard,
                 VariantPicker, OrderTimeline, PaymentVerificationCard
lib/           axios instance (baseURL, interceptors), TanStack Query
                client setup
hooks/          shared React hooks (useAuth, useCart, useDebounce, ...)
routes/          router configuration
styles/          Tailwind config, design tokens sourced from
                 packages/shared brand constants
```

**Rule:** a component, hook, type, schema, or utility used on more than one
page is written once in the locations above and imported — never
re-implemented per page. This applies within each app (admin vs client each
have their own `components/common/`) and across apps via
`packages/shared` for anything framework-agnostic (types, schemas,
constants, pure functions).

## Why `packages/shared` instead of duplicating types/schemas

Server, admin, and client all need to agree on the shape of a `Product`, an
`Order`, an `Address`, and the validation rules for each. Defining these
once in `packages/shared` and importing them via
`"@dreamora/shared": "workspace:*"` (pnpm workspace linking) means:

- Zod schemas used for client-side form validation are the exact same
  schemas the server uses as its authoritative check — no drift.
- TypeScript types for API payloads are shared, so a backend field rename is
  a compile error on the frontend instead of a silent runtime bug.
- Brand constants (colors, order/payment status enums, pagination defaults)
  have one definition, not three.

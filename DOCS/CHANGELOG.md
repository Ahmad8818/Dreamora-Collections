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

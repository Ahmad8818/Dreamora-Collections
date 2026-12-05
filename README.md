# Dreamora Collections

Production eCommerce platform for a Pakistani home-textile brand. Monorepo:
`server` (Express API), `admin` (React admin panel), `client` (React
storefront), `packages/shared` (shared types/constants/utils).

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)

## Architecture

```mermaid
flowchart LR
    C["Customer"] --> SF["Storefront<br/>client/"]
    AD["Admin"] --> AP["Admin panel<br/>admin/"]
    SF --> API["Express API<br/>server/"]
    AP --> API
    API --> DB[("MongoDB")]
    SH["packages/shared<br/>types · constants · utils"] -.-> SF
    SH -.-> API
```

See `CLAUDE.md` for the full architecture, business rules, and phase-by-phase
status. See `DOCS/` for domain-specific documentation.

## Prerequisites

- Node.js **>= 20**
- **pnpm** (`npm install -g pnpm`)
- A MongoDB connection string (local `mongod` or MongoDB Atlas)

## First-time setup

```bash
cd "Dreamora Collections"
pnpm install
```

This installs dependencies for `server`, `admin`, `client`, and
`packages/shared` in one pass and links `@dreamora/shared` between them.

Then create each app's `.env` from its example:

```bash
cp server/.env.example server/.env
cp admin/.env.example admin/.env
cp client/.env.example client/.env
```

Edit `server/.env` and set at minimum:
- `MONGO_URI` — your MongoDB connection string
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET` — any long
  random strings for local dev (e.g. `openssl rand -hex 32`)

The `CLIENT_URL` / `ADMIN_URL` / `SERVER_URL` defaults already match the
dev ports below, so you can leave those as-is locally.

## Build the shared package first

`admin`, `client`, and `server` all depend on `@dreamora/shared`. Build it
once before running the apps:

```bash
pnpm build:shared
```

## Run in development

In three terminals (or use a process manager of your choice):

```bash
pnpm dev:server   # http://localhost:5000  — health check at /health
pnpm dev:admin    # http://localhost:5174
pnpm dev:client   # http://localhost:5173
```

If everything is wired correctly, `admin` and `client` will each show a
"Foundation check" page with **Server connection: connected**.

## Useful scripts (from the repo root)

| Command | What it does |
|---|---|
| `pnpm dev:server` / `dev:admin` / `dev:client` | Run one app in dev mode |
| `pnpm build:all` | Build every package |
| `pnpm lint:all` | Lint every package |
| `pnpm typecheck:all` | Type-check every package with no emit |

## Current status

**Phase 1 — Project Foundation: COMPLETED** (scaffolding, tooling,
boot-check pages). No database models, real API routes, or real UI pages
exist yet — those begin at Phase 2. Full phase plan and status:
`CLAUDE.md` §24 / `DOCS/DEVELOPMENT_PHASES.md`.

If `pnpm install` or `pnpm dev:*` fails for you, please share the exact
error — this scaffold was written and syntax-checked without live package
resolution (no network access in the build environment), so a real install
is the first live verification it gets.

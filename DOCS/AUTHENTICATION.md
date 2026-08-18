# Authentication

## Overview

JWT-based auth with two tokens:

- **Access token** — short-lived (`JWT_ACCESS_EXPIRES_IN`, default `15m`),
  signed with `JWT_ACCESS_SECRET`, returned in the JSON response body.
  The frontend holds it in memory and sends it as
  `Authorization: Bearer <token>`. Never stored in a cookie.
- **Refresh token** — long-lived (`JWT_REFRESH_EXPIRES_IN`, default
  `30d`), signed with `JWT_REFRESH_SECRET`, sent **only** as an HTTP-only,
  signed, `secure` (in production), `sameSite=lax` cookie scoped to
  `/api/auth`. Never readable by JavaScript.

Registration requires full name, email, phone, password. Login accepts
**either email or phone** + password (`identifier` field). See
`packages/shared/src/validations/auth.validation.ts` for the exact Zod
schemas — the same schemas are meant to be reused by admin/client forms
for UX validation; the server always re-validates authoritatively via
`middleware/validate.ts`.

## Token invalidation strategy — no Redis, no per-session store

Every `User` document has a `refreshTokenVersion` counter. A refresh
token's payload includes the version it was issued under
(`{ sub, tokenVersion }`). On refresh, the server checks the token's
version against the user's current version — if they don't match, the
token is rejected.

- **Logout** increments `refreshTokenVersion`, which invalidates *every*
  outstanding refresh token for that user at once.
- **Trade-off, stated plainly:** because Dreamora deliberately has no
  Redis / per-device session store (CLAUDE.md §4), this means logging out
  on one device currently logs out all devices for that account. For a v1
  storefront this is an acceptable, simple, secure default. Per-device
  session tracking (a `RefreshSession` collection with individual token
  IDs) is listed in `DOCS/FUTURE_UPDATES.md` as a possible v2 improvement
  — not built now to avoid the added complexity/collection this phase
  doesn't need.

## Disposable / temp-email restriction

Sourced from the **`disposable-email-domains`** npm package — a bundled,
static list of known disposable-mail domains. Chosen specifically because
it requires **no network call and no API key**: the check
(`server/src/utils/disposableEmail.ts`) runs entirely offline against the
list shipped inside the package, so it behaves identically in every
environment (dev, CI, production) with zero external dependency risk. To
block an additional domain the bundled list misses, add it to the
`BLOCKED_DOMAINS` set in that file.

## Phone validation & normalization

Pakistani mobile numbers only. `packages/shared/src/utils/phone.ts`:
- `PAKISTANI_PHONE_REGEX` validates common input shapes
  (`03001234567`, `+923001234567`, `923001234567`).
- `normalizePakistaniPhone()` converts any accepted input into one
  canonical stored form: `+923001234567`. This runs before every
  uniqueness check and before saving, so the same number can never be
  registered twice under two different formats.

## Password rules

- Minimum 8 characters, at least one letter and one number (Zod schema).
- Hashed with **bcrypt**, 12 salt rounds (`server/src/utils/password.ts`).
- `passwordHash` is `select: false` on the `User` model — never returned
  by any query unless explicitly requested with `.select('+passwordHash')`
  (only done internally during login).

## Admin account

Single admin user for v1 (CLAUDE.md §45 — no RBAC). The admin is a normal
`User` document with `role: 'admin'`, created via a seed script rather
than a public registration endpoint (there is intentionally no
"register as admin" API):

```bash
# server/.env — set before seeding
ADMIN_EMAIL=admin@dreamoracollections.pk
ADMIN_PASSWORD=a-strong-password-min-8-chars
ADMIN_FULL_NAME=Dreamora Admin
ADMIN_PHONE=03001234567

pnpm --filter @dreamora/server seed:admin
```

The script (`server/src/scripts/seedAdmin.ts`) is idempotent — running it
again with a new `ADMIN_PASSWORD` rotates the existing admin's password
rather than creating a duplicate account. These `ADMIN_*` variables are
deliberately **not** part of the main `config/env.ts` schema — they're
only read by this one-off script, not required for normal server boot.

Admin routes are protected the same way customer routes are — real JWT
verification via `authenticate`, plus an explicit
`authorizeRoles('admin')` check — never a frontend-only guard
(CLAUDE.md §68). That middleware pairing is built now in
`server/src/middleware/auth.ts` so every admin route added from Phase 5
onward already has it available.

## Middleware

- `middleware/auth.ts`
  - `authenticate` — verifies the access token, sets `req.user = { id, role }`.
  - `authorizeRoles(...roles)` — used after `authenticate`; 403s if the
    user's role isn't in the allowed list.
- `middleware/rateLimiters.ts` — `authLimiter`, a stricter rate limit
  (20 requests / 15 min) applied to `/register` and `/login` specifically,
  on top of the global app-wide limiter, as brute-force protection.

## Routes (`/api/auth`, mounted in `routes/index.ts`)

| Method | Path | Auth required | Notes |
|---|---|---|---|
| POST | `/register` | none | rate-limited, disposable-email + uniqueness checked |
| POST | `/login` | none | rate-limited, accepts email or phone |
| POST | `/refresh` | refresh cookie | rotates the access token; reuses cookie's version |
| POST | `/logout` | access token | invalidates all sessions (see trade-off above) |
| GET | `/me` | access token | returns the current user |
| PATCH | `/me` | access token | updates `fullName` only for now |

## Email integration

`config/mailer.ts` configures a single Nodemailer transporter from the
`SMTP_*` env vars. If SMTP isn't configured (e.g. local dev), sends are
silently skipped with a debug log — registration must never fail just
because email isn't set up in a given environment. `services/email.service.ts`
is the one function (`sendEmail`) every domain calls; templates
(`server/src/emails/*.email.ts`) are kept separate from the business logic
that triggers them, per CLAUDE.md §56. Only a welcome email exists so far;
order/payment/status emails are added in Phase 13.

# API Documentation

Base URL: `SERVER_URL/api` (e.g. `http://localhost:5000/api`). All
responses follow the standard envelope from CLAUDE.md section 9:

```json
{ "success": true, "data": {}, "message": "optional" }
{ "success": false, "message": "Readable error", "errors": [{ "field": "email", "message": "..." }] }
```

`GET /health` (outside `/api`) returns server status for boot/deploy checks.

## Auth — `/api/auth` (Phase 3)

| Method | Path | Auth | Body | Notes |
|---|---|---|---|---|
| POST | `/auth/register` | none | `{ fullName, email, phone, password }` | rate-limited; blocks disposable emails; sets refresh cookie |
| POST | `/auth/login` | none | `{ identifier, password }` | `identifier` = email or Pakistani phone |
| POST | `/auth/refresh` | refresh cookie | - | issues a new access token |
| POST | `/auth/logout` | Bearer access token | - | invalidates all sessions for the user |
| GET | `/auth/me` | Bearer access token | - | returns the current user |
| PATCH | `/auth/me` | Bearer access token | `{ fullName? }` | updates profile |

Full behavior and token strategy: `DOCS/AUTHENTICATION.md`.

## Not yet built

Catalog (`/products`, `/categories`), cart/checkout, orders, addresses,
reviews, shipping, payment methods/verifications, deals, hero,
announcement, and all `/admin/*` routes are added phase by phase — see
`CLAUDE.md` section 24 for the schedule. This file grows one section per
phase as each is built; it is not written in advance of the code.

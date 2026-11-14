# Environment Variables

Each app (`server`, `admin`, `client`) has its own `.env` (git-ignored).
Never commit real secrets. `.env.example` files (created in Phase 1) mirror
these keys with placeholder values.

## `server/.env`

| Variable | Purpose |
|---|---|
| `NODE_ENV` | `development` \| `production` \| `test`. `test` disables the checkout rate limiter (`checkoutLimiter`) so the E2E suite is deterministic and re-runnable — never set it in a real deployment |
| `PORT` | Port the Express server listens on |
| `MONGO_URI` | MongoDB connection string. **Checkout uses multi-document transactions, which require a replica set** (MongoDB Atlas satisfies this; a standalone `mongod` — like the `localhost` string in `.env.example` — does not, and order creation/cancel will fail there). See `DOCS/TROUBLESHOOTING.md` |
| `JWT_ACCESS_SECRET` | Signs short-lived access tokens |
| `JWT_ACCESS_EXPIRES_IN` | e.g. `15m` |
| `JWT_REFRESH_SECRET` | Signs refresh tokens |
| `JWT_REFRESH_EXPIRES_IN` | e.g. `30d` |
| `CLIENT_URL` | Storefront origin, for CORS + email links |
| `ADMIN_URL` | Admin origin, for CORS |
| `SERVER_URL` | Public server URL, for absolute asset links |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary account |
| `CLOUDINARY_API_KEY` | Cloudinary account |
| `CLOUDINARY_API_SECRET` | Cloudinary account |
| `SMTP_HOST` | Nodemailer transport |
| `SMTP_PORT` | Nodemailer transport |
| `SMTP_USER` | Nodemailer transport |
| `SMTP_PASSWORD` | Nodemailer transport |
| `SMTP_FROM_EMAIL` | "From" address for transactional email |
| `COOKIE_SECRET` | Signs/encrypts the refresh-token cookie |
| `RATE_LIMIT_WINDOW_MS` | Rate limiter config |
| `RATE_LIMIT_MAX` | Rate limiter config |
| `DISPOSABLE_EMAIL_BLOCKLIST_SOURCE` | Where the disposable-domain list is loaded from — documented fully in `AUTHENTICATION.md` once Phase 3 is built |

## `admin/.env`

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Server API base URL the admin app calls |

## `client/.env`

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Server API base URL the storefront calls |
| `VITE_WHATSAPP_NUMBER` | Number used by the fixed WhatsApp support button |

No API keys, database URIs, or SMTP/Cloudinary secrets are ever present in
`admin` or `client` source — those stay server-side only.

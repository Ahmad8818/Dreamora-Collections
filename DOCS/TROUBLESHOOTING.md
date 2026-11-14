# TROUBLESHOOTING

Living log of real errors encountered and their root cause + fix. Populated as
issues actually occur, never pre-filled with hypothetical problems.

---

## The core lesson: `pnpm dev` (tsx) passing does NOT prove production works

`tsx` (esbuild) is **lenient** — it transpiles without full typechecking and,
critically, loads things pure Node ESM rejects. Pure Node ESM
(`node dist/server.js`, i.e. `pnpm start`) is **strict**. Both Phase 4 runtime
bugs below passed `typecheck`, `build`, and `lint`, and ran fine under
`pnpm dev`, yet crashed or misbehaved only on the compiled/lean production path.

**Rule:** before marking a backend phase done, run the *compiled* server
(`pnpm --filter @dreamora/server build && pnpm --filter @dreamora/server start`)
against a live MongoDB and exercise the real endpoints — not just `pnpm dev`.

---

## 1. Production boot crash — `ERR_IMPORT_ATTRIBUTE_MISSING` (Phase 4 verification)

**Symptom:** `pnpm dev` ran fine, but `node dist/server.js` crashed on boot:

```
TypeError [ERR_IMPORT_ATTRIBUTE_MISSING]: Module "…/disposable-email-domains/index.json"
needs an import attribute of "type: json"
```

**Root cause:** the `disposable-email-domains` package's `main` points directly
at `index.json`. Under pure Node ESM a JSON import **requires** an explicit
import attribute. `tsx`/esbuild loads JSON without one, which is exactly why it
was invisible in `dev` and only appeared in the built artifact.

**Fix** (`server/src/utils/disposableEmail.ts`): add the attribute —

```ts
import disposableDomains from 'disposable-email-domains' with { type: 'json' };
```

Verified the attribute survives compilation into `dist/` and the server boots
past it. (The related env vars `resolveJsonModule: true` in tsconfig were
already set; the missing piece was the runtime attribute, not the compile-time
one.)

---

## 2. API contract inconsistency — `_id`/`__v` on reads vs `id` on writes (Phase 4 verification)

**Symptom:** write endpoints returned `{ id: "…" }` (per the shared types) but
list/detail endpoints returned `{ _id: {…}, __v: 0 }`. E2E list-membership
checks that looked up `item.id` failed even though the data was present, and
both frontends (which rely on `@dreamora/shared` types mandating `id: string`)
would have broken.

**Root cause:** the model-level `toJSONPlugin` (renames `_id`→`id`, drops
`__v`) only runs on **hydrated documents** via `.toJSON()`. All read paths use
`.lean()` for performance, which returns raw POJOs and **bypasses the toJSON
transform** entirely. So writes (`.toJSON()`) and reads (`.lean()`) drifted.

**Fix:** a recursive `serialize()` normalizer
(`server/src/utils/serialize.ts`) mirrors the toJSON transform for plain
objects (`_id`→`id`, strip `__v`, recurse into arrays/plain objects, leave
ObjectId/Date/class instances untouched). It's applied once at the single choke
point every response funnels through — `sendSuccess` in
`server/src/utils/apiResponse.ts`. This fixes every current and future endpoint
for free, including nested populated categories and embedded variants, and is
idempotent (write responses already lack `_id`/`__v`, so they pass through
unchanged). Verified: raw wire JSON contains no `_id`/`__v` on list, detail,
populated, or embedded shapes.

---

## 3. `EADDRINUSE :::5000` while iterating (environment, not a code bug)

**Symptom:** starting the server failed with `EADDRINUSE`. A lingering
`tsx watch` parent had respawned a child on port 5000 after a watched source
file was edited.

**Fix:** tree-kill the watcher parent by PID
(`taskkill //F //T //PID <pid>` in Git Bash on Windows). Identify the right PID
first (e.g. via `Get-CimInstance Win32_Process` command-line listing) so you
don't kill unrelated editor/node processes. When running one-off compiled-server
checks, prefer `pnpm start` over leaving a `tsx watch` running.

---

## 4. `pnpm seed:admin` — "command not found" at the root

**Symptom:** `pnpm seed:admin` from the repo root errors.

**Root cause:** `seed:admin` is a **server-package** script, not a root
workspace script.

**Fix:** run it filtered to the server package:

```bash
pnpm --filter @dreamora/server seed:admin
```

---

## 5. Checkout fails with a transaction error on standalone MongoDB (Phase 7)

**Symptom:** `POST /api/orders` (or `POST /api/orders/:id/cancel`) throws
something like `Transaction numbers are only allowed on a replica set member or
mongos`, and no order is created.

**Root cause:** order creation and cancellation wrap their stock
decrement/restock in a **multi-document transaction**
(`session.withTransaction(...)` in `server/src/services/order.service.ts`) — this
is mandatory to prevent overselling and half-decremented inventory
(`DOCS/INVENTORY.md` §3). MongoDB **only supports transactions on a replica set
(or a sharded cluster)**. A plain standalone `mongod` — including the
`mongodb://localhost:27017/...` string shipped in `server/.env.example` — cannot
run them.

**Fix:** point `MONGO_URI` at a replica-set-backed deployment.
- **MongoDB Atlas** (what this project uses in dev/prod) is a replica set out of
  the box — nothing to configure.
- For a **local** standalone, either use Atlas, or start `mongod` with a
  replica set and initiate it once:

  ```bash
  mongod --replSet rs0 --dbpath /your/db/path
  ```
  ```bash
  mongosh --eval "rs.initiate()"
  ```

  Then use `mongodb://localhost:27017/dreamora?replicaSet=rs0`.

Catalog/auth/shipping/payment reads and writes work fine on a standalone; only
the Phase 7 checkout/cancel paths need the replica set.

---

## 6. Checkout returns `429 Too many checkout attempts` while testing (Phase 7)

**Symptom:** an automated test or rapid manual retries of `POST /api/orders`
starts getting `429` after ~10 requests in a minute.

**Root cause:** `checkoutLimiter` (`server/src/middleware/rateLimiters.ts`) caps
order creation at 10/min per client to prevent order/stock-decrement spam.

**Fix:** this is intended in development/production. For the E2E suite, run the
server with `NODE_ENV=test` — the limiter has `skip: () => process.env.NODE_ENV
=== 'test'`, so it is fully disabled under test and the suite stays deterministic
and re-runnable (`DOCS/ENVIRONMENT_VARIABLES.md`). Never set `NODE_ENV=test` in a
real deployment.

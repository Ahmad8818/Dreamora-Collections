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

## Catalog — public reads (Phase 4)

Guest-accessible, read-only, **active records only**. Response `data` always
carries `{ id }` (never `_id`/`__v`) — see §serialize note below.

| Method | Path | Body/Query | Notes |
|---|---|---|---|
| GET | `/categories` | - | active categories, display-ordered (`sortOrder`, then name) |
| GET | `/categories/:slug` | - | active category by slug; `404` if missing/inactive |
| GET | `/products` | query (below) | paginated `{ items, page, pageSize, totalItems, totalPages }` of active products |
| GET | `/products/:slug` | - | active product by slug, with **active** variants embedded (sorted by price) + populated `category` (`name`,`slug`); `404` if missing/inactive |

`GET /products` query params: `category` (id **or** slug), `minPrice`,
`maxPrice` (both applied against `startingPrice`), `search` (matches
`name`/`tags`, input escaped against regex injection), `sort`
(`newest` \| `price_asc` \| `price_desc` \| `name_asc` \| `name_desc`, default
`newest`), `page`, `pageSize`. An unknown category yields an empty page, not an
error.

## Catalog — admin management (Phase 4)

All under `/api/admin/*`. The **entire** `/api/admin` namespace is guarded once
(in `routes/index.ts`) by `authenticate` + `authorizeRoles('admin')`, so every
route below requires a Bearer access token for the single admin account —
unauthenticated calls get `401`, non-admin get `403`. Admin reads return **all**
records (active + inactive).

### Categories — `/api/admin/categories`
| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/` | - | all categories |
| POST | `/` | `{ name, slug?, description?, image?, isActive?, sortOrder?, seo? }` | slug auto-derived+uniqued if omitted; explicit slug must be free (`409`) |
| PATCH | `/reorder` | `[{ id, sortOrder }]` | bulk display-order update; declared before `/:id` |
| GET | `/:id` | - | one category |
| PATCH | `/:id` | partial of create body | slug only changes if explicitly provided (`409` if taken) |
| DELETE | `/:id` | - | `409` if any product still assigned to it |

### Products — `/api/admin/products`
| Method | Path | Body/Query | Notes |
|---|---|---|---|
| GET | `/` | query: `category`,`status`(active/inactive),`search`,`sort`,`page`,`pageSize` | all products |
| POST | `/` | `{ name, category, slug?, shortDescription?, description?, fabric?, whatsIncluded?[], careInstructions?, images?[], tags?[], variantGroups?[], isActive?, seo? }` | `400` if category missing; `startingPrice` always starts `null` |
| GET | `/:id` | - | product with **all** variants embedded + populated category |
| PATCH | `/:id` | partial of create body | changing `variantGroups` is **not** retroactive (see `DOCS/VARIANT_SYSTEM.md` §9) |
| DELETE | `/:id` | - | cascades to variants; orders keep their snapshots |

`variantGroups`: `[{ name, values[] }]`, max 6 groups, names unique, values
unique per group.

### Variants — `/api/admin/variants`
| Method | Path | Body/Query | Notes |
|---|---|---|---|
| GET | `/?productId=<id>` | - | product-scoped list (`404` if product missing) |
| POST | `/` | `{ product, attributes[], price, weightKg, sku?, compareAtPrice?, stock?, lowStockThreshold?, images?[], isActive? }` | validates attributes vs product groups; `400`/`409` on the rules below |
| PATCH | `/:id` | partial of create body | re-validates changed fields on merged state |
| DELETE | `/:id` | - | recomputes product `startingPrice` |

Variant rule → status: wrong attribute count / unknown group or value / no
groups declared → `400`; duplicate combination or duplicate SKU → `409`;
`compareAtPrice <= price` → `400`. Attributes are normalized to the product's
canonical casing. SKU auto-generated if omitted. `startingPrice` is recomputed
after every create/update/delete. Full rules: `DOCS/VARIANT_SYSTEM.md`.

## Uploads — `/api/admin/uploads` (Phase 4)

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/image` | multipart: `image` (file) + `folder` | admin only; returns `{ url, publicId }` |

`folder` must be one of `products`, `categories`, `variants`, `hero`,
`payment`, `reviews`. The file is validated for MIME/size (`middleware/upload.ts`),
streamed to Cloudinary, and only the resulting `secure_url` is persisted — no
binary image data touches MongoDB (CLAUDE.md §22). Upload is decoupled from
entity CRUD: upload first, then include the returned `url` in the create/update
payload. Returns `500` with a clear message if `CLOUDINARY_*` env vars are unset.

## Response shape note (`id`, not `_id`)

Every successful response passes through `serialize()` at the `sendSuccess`
choke point, so `data` always uses `{ id: string }` and never leaks Mongo's
`_id`/`__v` — including nested populated refs and embedded subdocuments. See
`DOCS/TROUBLESHOOTING.md` §2 for why.

## Shipping — configuration & quote (Phase 6)

The server is the **sole authority** on the shipping charge; the public quote
is display-only. Full logic: `DOCS/SHIPPING.md`.

### Public
| Method | Path | Query | Notes |
|---|---|---|---|
| GET | `/shipping/quote` | `city?` | `{ city, charge, isDefault }`; `city` optional → store default; unknown city → default (not an error) |

Resolution: an **active** city rule wins; otherwise the store default. A paused
city rule falls back to the default.

### Admin — `/api/admin/shipping`
| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/settings` | - | the singleton store default (created with `200` if absent) |
| PATCH | `/settings` | `{ defaultCharge }` | upserts the singleton (`0 … 1,000,000`) |
| GET | `/rules` | - | all city rules, sorted by `city` |
| POST | `/rules` | `{ city, charge, isActive? }` | `409` if a rule for that city exists; `city` stored lowercase/trimmed |
| PATCH | `/rules/:id` | partial of create body | `404` if missing; `409` if the new city collides with another rule |
| DELETE | `/rules/:id` | - | `404` if missing |

## Payment methods — configuration (Phase 6)

Method **configuration** only; the manual verification flow (transaction ID +
screenshot, admin verify/reject) is **Phase 10**. Full rules: `DOCS/PAYMENTS.md`.

### Public — `/api/payment-methods`
| Method | Path | Notes |
|---|---|---|
| GET | `/` | **active** methods only, sorted by `sortOrder` then `label`; exposes account details on purpose (the customer needs them to pay) |

### Admin — `/api/admin/payment-methods`
| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/` | - | all methods (active + inactive), sorted |
| POST | `/` | `{ type, label, accountTitle?, accountNumber?, iban?, qrImage?, instructions?, isActive?, sortOrder? }` | one config per `type` (`409` if it exists); manual methods must be payable (`400`) |
| PATCH | `/reorder` | `{ items: [{ id, sortOrder }] }` | bulk display-order update; declared **before** `/:id` |
| GET | `/:id` | - | one method (`404` if missing) |
| PATCH | `/:id` | partial of create body **minus `type`** | `type` is immutable; re-checks the payable rule on the merged doc (`400`); `404` if missing |
| DELETE | `/:id` | - | `404` if missing |

`type` is one of `COD`, `BANK_TRANSFER`, `EASYPAISA`, `JAZZCASH` and is
**create-only**. A manual method (any type except `COD`) must carry at least
one of `accountNumber` / `iban` / `qrImage` / `instructions`.

## Cart & Checkout — orders (Phase 7)

The **server is the sole authority** on every price, stock level, shipping
charge, and order total — client-submitted amounts are display-only and never
trusted (CLAUDE.md §9). Full behavior: `DOCS/ORDERS.md`, `DOCS/INVENTORY.md` §3.

### Cart — `/api/cart` (public, guest-accessible)
| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/cart/validate` | `{ items: [{ variantId, quantity }], city? }` | stateless re-pricing + availability check; **never reserves stock**; never `400`s on bad lines |

`items`: 1–50 lines, each `quantity` an integer `1…99`; duplicate `variantId`
lines are merged. Returns:

```json
{ "success": true, "data": {
  "lines": [{
    "variantId", "productId", "slug", "productName", "productImage?",
    "sku", "attributes": [{ "group", "value" }],
    "unitPrice",        // server truth (variant's current price)
    "requestedQty", "maxAvailable", "effectiveQty",  // effectiveQty = min(requested, stock)
    "lineTotal", "available", "quantityAdjusted",
    "issue"             // "unavailable" | "out_of_stock" | "limited_stock" | null
  }],
  "subtotal",           // sum of AVAILABLE lines only
  "shipping": { "city", "charge", "isDefault" },
  "estimatedTotal",     // subtotal + shipping.charge (no discount in v1)
  "hasUnavailableItems", "hasAdjustments"
}}
```

A removed/inactive variant or product comes back flagged (`available:false`,
`issue:"unavailable"`), not as an error, so the cart page can render exactly
what changed. The client compares each returned `unitPrice` to its cached price
to show a "price updated" notice — there is no server price-changed flag.

### Orders — `/api/orders` (customer auth on every route)
Each route runs `authenticate` + `authorizeRoles('customer')`. All reads/cancels
are **ownership-scoped**: another customer's order id returns `404` (never leaks
existence). Response `data` uses `{ id }` (never `_id`/`__v`).

| Method | Path | Body/Query | Notes |
|---|---|---|---|
| POST | `/orders` | `{ items: [{ variantId, quantity }], shippingAddress, paymentMethodId, orderNotes? }` | `201`; validates + atomically decrements stock in a transaction; light `checkoutLimiter` (10/min) |
| GET | `/orders` | query: `page?`, `pageSize?` | paginated `{ items, page, pageSize, totalItems, totalPages }`, newest first |
| GET | `/orders/:id` | - | one of my orders; `404` if not mine/missing |
| POST | `/orders/:id/cancel` | `{ reason? }` | self-cancel **before `SHIPPED`** only; restocks each line; `409` once shipped |

`shippingAddress`: `{ fullName, phone, houseNo, street, city, province, postalCode? }`
— `phone` must be a valid Pakistani mobile (normalized to `+92…`); snapshotted
onto the order. `paymentMethodId` is looked up server-side: `404` if missing,
`400` if inactive; the method's `type` is snapshotted as `paymentMethodType`.

**Create outcomes:**
- COD → `201`, `paymentStatus: PENDING`. Manual method → `201`,
  `paymentStatus: VERIFICATION_PENDING`. `orderStatus` is always `NEW`.
- A missing/inactive item → `400` with per-item `errors[]`.
- Insufficient stock (incl. losing a concurrent race for the last unit) →
  `409`; the transaction rolls back and **no** stock is decremented.

Order status (`NEW→CONFIRMED→PROCESSING→SHIPPED→OUT_FOR_DELIVERY→DELIVERED`, or
`CANCELLED`) and payment status (`PENDING`/`VERIFICATION_PENDING→PAID` or
`REJECTED`) are two independent fields (`DOCS/ORDERS.md`). Admin status
transitions and the manual payment verify/reject flow are **Phase 10**.

## Not yet built

Addresses, reviews, payment verifications, deals, hero, and announcement routes
are added phase by phase — see `CLAUDE.md` section 24 for the schedule. This
file grows one section per phase as each is built; it is not written in advance
of the code.

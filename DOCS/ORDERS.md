# ORDERS

Order/payment status state machines, the cancellation rule, the snapshot
design, and the server-authoritative checkout algorithm.

**Phase status:** the `Order` model lands in **Phase 2**; the checkout backend
that *populates* it — cart pricing, order creation with atomic stock decrement,
customer order read + self-cancel — is **Phase 7 (Cart & Checkout Backend)**.
Admin order management (status transitions) and the manual payment-verification
flow (transaction ID + screenshot, verify/reject) are **Phase 10**; the customer
tracking-timeline UI is **Phase 11**; order emails are **Phase 13**.

Related: `DOCS/INVENTORY.md` (§3 order-time re-validation), `DOCS/PAYMENTS.md`,
`DOCS/SHIPPING.md`, `DOCS/DATABASE.md`, `DOCS/API_DOCUMENTATION.md`.
Code (Phase 7): `server/src/services/order.service.ts`,
`server/src/services/cart.service.ts`,
`packages/shared/src/validations/{cart,order}.validation.ts`,
`packages/shared/src/utils/money.ts`, `packages/shared/src/types/order.ts`.
Constants: `packages/shared/src/constants/order.ts`.

---

## 1. Two independent status fields

An order carries **two** status fields that change independently and have
different owners (CLAUDE.md §16) — never a single combined enum.

### Order status (`orderStatus`) — fulfilment progress
```text
NEW → CONFIRMED → PROCESSING → SHIPPED → OUT_FOR_DELIVERY → DELIVERED

any pre-SHIPPED state ──────→ CANCELLED   (terminal)
```
- Every order is created as **`NEW`**.
- Forward transitions (`CONFIRMED`…`DELIVERED`) are driven by the admin in
  **Phase 10** — not implemented in Phase 7.
- **`CANCELLED`** is terminal. In Phase 7 the only writer of `CANCELLED` is the
  **customer self-cancel** (see §4); admin-initiated cancel is Phase 10.

### Payment status (`paymentStatus`) — money verification
```text
COD:            PENDING ───────────────────────────→ (PAID, set by admin, Phase 10)
Manual methods: VERIFICATION_PENDING → PAID
                                     └→ REJECTED
```
- **COD** needs no verification → created as **`PENDING`**.
- **Bank Transfer / Easypaisa / JazzCash** (the manual methods) → created as
  **`VERIFICATION_PENDING`**; the customer submits a transaction id + screenshot
  and the admin verifies (`PAID`) or rejects (`REJECTED`) — that submission/
  verify/reject flow is **Phase 10**, not Phase 7.

The mapping at order creation is decided by `paymentRequiresVerification(type)`
(shared) — `true` for every type except `COD`.

## 2. Everything is a snapshot

An order **never** depends on a live `Product` / `ProductVariant` / `Address`
document (CLAUDE.md §7, DATABASE.md). At creation the server copies, per line:
`product` + `variant` ids (for reference only), `productName`, `productImage`,
`sku`, `attributes`, `unitPrice`, `quantity`, `weightKg`, `lineTotal`. The
delivery address is snapshotted as `shippingAddress` (`fullName`, `phone`,
`houseNo`, `street`, `city`, `province`, `postalCode?`). A later catalog edit,
price change, variant deletion, or address change therefore can **never** rewrite
order history. Types: `OrderItem`, `ShippingAddressSnapshot` in
`@dreamora/shared`.

`statusHistory[]` is an append-only audit trail of `{ status, changedAt, note }`;
the first entry is `{ NEW, …, 'Order placed' }`. `orderNumber` is a
human-friendly `DRM-YYMMDD-XXXXX` (5 uppercase base36 chars), unique-indexed,
re-rolled on the vanishingly rare collision.

## 3. Checkout algorithm (`createOrder`) — server is the sole authority

Client-submitted prices, quantities, and totals are **display-only and never
trusted** (CLAUDE.md §9). `POST /api/orders` runs, in order:

1. **Resolve the payment method** by `paymentMethodId` → `404` if it doesn't
   exist, `400` if it's inactive. Snapshot `method.type` as `paymentMethodType`.
   (Taking an id, not a raw type string, means the client can't invent a method.)
2. **Merge** duplicate variant lines (sum quantities) so a variant appearing
   twice is a single decrement.
3. **Load** the referenced variants (`_id $in`) and their products; build maps.
4. **Validate every line, decrementing nothing yet:**
   - variant exists, else `400`;
   - variant is active **and** product exists + active, else `400`
     (`"…is no longer available."`);
   - `stock >= quantity`, else collected as a **`409`**
     (`"Only N left of …"`).
   Availability failures (`400`) and stock failures (`409`) are collected with
   per-item `errors[]`; **any** failure aborts the whole order — nothing is
   half-ordered.
5. **Re-price** each surviving line from `variant.price` (server truth) and build
   the snapshot; `lineTotal = unitPrice × quantity`.
6. **Compute totals server-side:** `subtotal = Σ lineTotal`;
   `shippingCharge = resolveShippingCharge(shippingAddress.city).charge`
   (SHIPPING.md — active city rule else store default);
   `discountAmount = 0` (no discount engine in v1 — deals are Phase 12);
   `total = max(0, subtotal + shippingCharge − discountAmount)`.
7. **Payment status** from step 1's type (COD → `PENDING`, else
   `VERIFICATION_PENDING`).
8. **Atomic commit in ONE transaction** (`session.withTransaction`,
   INVENTORY.md §3): for each line, a guarded conditional decrement
   `updateOne({ _id, stock: { $gte: qty } }, { $inc: { stock: -qty } }, { session })`;
   if `modifiedCount !== 1` (a concurrent order took the last unit) → throw
   `409` → the whole transaction rolls back, so nothing is left half-decremented
   and no oversell is possible. Then `Order.create([...], { session })` with
   `orderStatus: NEW`, the computed money, the snapshots, and the initial
   `statusHistory` entry.

Money is whole-PKR integers throughout (`packages/shared/src/utils/money.ts`:
`computeLineTotal`, `computeSubtotal`, `computeOrderTotal`) — the same pure
functions the storefront reuses for display, so client and server never drift.

## 4. Cancellation rule (customer self-cancel)

A customer may cancel **only before the order ships** (CLAUDE.md §16), enforced
server-side — never merely hidden in the UI. `cancelMyOrder`:

- Re-reads the order **inside a transaction**, scoped to the owner, so two
  concurrent cancels can't both restock.
- If `orderStatus ∈ NON_CANCELLABLE_ORDER_STATUSES`
  (`SHIPPED`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED`) → **`409`**
  (`"This order can no longer be cancelled."`) and **no** stock is touched.
- Otherwise it **restocks** each line — `$inc: +quantity`, the exact inverse of
  the creation decrement — sets `orderStatus = CANCELLED`, `cancelledAt`,
  optional `cancelReason`, and appends a `statusHistory` entry, all in the
  transaction.

## 5. Cart validation (`POST /api/cart/validate`) — stateless, never 400s on bad lines

The cart is **stateless**: the client owns it (localStorage) for guests and
logged-in users alike; the server stores nothing and reserves nothing
(CLAUDE.md §2, §13). `validateCart` re-prices and availability-checks a cart and
reports problems **per line** instead of failing the request, so the storefront
cart page can render exactly what changed. Per line it returns `unitPrice`
(server truth), `maxAvailable` (current stock), `effectiveQty`
(`min(requested, stock)`), `lineTotal`, `available`, `quantityAdjusted`, and an
`issue` (`unavailable` | `out_of_stock` | `limited_stock` | `null`). It also
returns `subtotal` (sum of **available** lines only), a live `shipping` quote for
the optional `city`, `estimatedTotal`, and the `hasUnavailableItems` /
`hasAdjustments` booleans. The client compares each returned `unitPrice` against
its cached price to surface a "price updated" notice — there is no server-side
price-changed flag because the server price simply wins.

## 6. Ownership scoping

Every customer order read/cancel is scoped to `req.user.id`. Requesting another
customer's order returns **`404`** (never `403`) so the API never leaks whether
someone else's order id exists.

## 7. Endpoints (Phase 7)

Full request/response detail in `DOCS/API_DOCUMENTATION.md`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/cart/validate` | none (guest ok) | server-priced, availability-checked cart |
| POST | `/api/orders` | customer | create an order (atomic decrement + snapshot) |
| GET | `/api/orders` | customer | list my orders (paginated, newest first) |
| GET | `/api/orders/:id` | customer | one of my orders (`404` if not mine) |
| POST | `/api/orders/:id/cancel` | customer | self-cancel before ship (restocks) |

`POST /api/orders` additionally passes through a light `checkoutLimiter`
(10/min) to prevent order/stock-decrement spam; it is disabled under
`NODE_ENV=test` so the E2E suite is deterministic (see
`DOCS/ENVIRONMENT_VARIABLES.md`).

## 8. Out of scope (later phases)

Admin order status transitions + manual payment verify/reject (Phase 10);
customer tracking-timeline UI + verified-purchase reviews (Phase 11);
deals/coupons affecting `discountAmount` (Phase 12); order/payment emails
(Phase 13). Cancellation is a status change only — there is no automated refund
engine in v1 (returns/exchanges are handled manually by admin — CLAUDE.md §18).

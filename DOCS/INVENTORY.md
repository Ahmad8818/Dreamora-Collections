# INVENTORY

Stock-per-variant rules, the low-stock threshold, and the order-time
re-validation / atomic-decrement strategy that prevents overselling.

**Phase status:** the stock *model* (per-variant `stock` + `lowStockThreshold`)
lands in Phase 4 alongside the catalog. The order-time re-validation and atomic
decrement described in §3 are **implemented in Phase 7 (Cart & Checkout
Backend)** — `server/src/services/order.service.ts`; the low-stock admin
surfacing (§4) is deferred to the **Phase 10 admin orders/inventory UI**.

Related: `DOCS/VARIANT_SYSTEM.md`, `DOCS/ORDERS.md`, `DOCS/DATABASE.md`.
Code (Phase 4): `server/src/models/ProductVariant.model.ts`.
Code (Phase 7): `server/src/services/order.service.ts` (decrement on create,
restock on cancel), `server/src/services/cart.service.ts` (availability check,
no decrement).

---

## 1. Stock is tracked per variant

Stock lives on `ProductVariant`, never on `Product` — a product is an abstract
listing, a variant is the sellable unit (CLAUDE.md §13). Fields:

| Field | Type | Meaning |
|---|---|---|
| `stock` | number, ≥ 0, default `0` | units currently available for that exact combination |
| `lowStockThreshold` | number, default `5` | at/below this (and > 0) the variant is "low stock" for admin alerts |
| `isActive` | boolean | an inactive variant is not sellable regardless of stock |

An index on `{ stock: 1 }` supports fast low-stock / out-of-stock queries for
the admin dashboard.

## 2. The cart does NOT reserve stock

Adding to cart never decrements or holds stock (CLAUDE.md §13). Stock is only
committed at **order creation**. This means two customers can both hold the
same last unit in their carts; whoever checks out first gets it, and the
server rejects the other at order time (§3). This is intentional — reserving
stock in the cart would require expiry/GC machinery (and, realistically, a
cache/queue), and Redis is explicitly forbidden (CLAUDE.md §4).

## 3. Order-time re-validation & atomic decrement (Phase 7 — implemented)

Client-submitted prices/quantities are display-only and never trusted
(CLAUDE.md §9). At order creation (`createOrder` in
`server/src/services/order.service.ts`) the server does, for **every** line
item:

1. Re-fetch the variant by id and confirm it still **exists**.
2. Confirm it is **active** and its product exists + is active.
3. Confirm **`stock >= requestedQty`**.
4. Re-read the **price** from the DB (never the client's number) for order math.
5. **Atomically decrement** with a guarded update, inside a transaction —
   `updateOne({ _id, stock: { $gte: qty } }, { $inc: { stock: -qty } }, { session })` —
   so two concurrent orders can't both take the last unit (the loser's
   `modifiedCount` is `0` → the order throws `409` and the whole transaction
   rolls back).

Steps 1–3 run first with **nothing decremented**; a missing/inactive item is a
`400` and an insufficient-stock item is a `409`, each with a clear per-item
message, and any failure aborts the whole order. Only once every line is valid
does step 5 run, and it runs inside one `session.withTransaction(...)` so a
partial failure rolls the entire decrement set back. The transaction requires a
MongoDB replica set — see `DOCS/ENVIRONMENT_VARIABLES.md` and
`DOCS/TROUBLESHOOTING.md`.

**Restock on cancel:** a customer self-cancel before shipping
(`cancelMyOrder`) re-increments each line's stock (`$inc: +qty`) inside a
transaction — the exact inverse of the creation decrement — so cancelling an
order returns its units to sale. Cancellation after `SHIPPED` is refused (`409`)
and touches no stock. See `DOCS/ORDERS.md` §4.

## 4. Low-stock & out-of-stock surfacing (admin)

The admin dashboard/inventory view (Phase 5/10) will query:

- **Out of stock:** `stock === 0` on an active variant.
- **Low stock:** `0 < stock <= lowStockThreshold`.

The threshold is per-variant (default 5) so different items can have different
alert points. These are read-time aggregations over the live variant
collection — never precomputed or faked in the frontend (CLAUDE.md §10).

## 5. Restocking

Restocking is a normal variant update (`PATCH /api/admin/variants/:id` with a
new `stock`). There is no separate stock-movement ledger in v1; the current
`stock` number is the single source of truth. A movement/audit log is noted as
a possible future improvement in `DOCS/FUTURE_UPDATES.md`.

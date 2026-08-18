# Database

MongoDB + Mongoose. Every model applies `baseSchemaOptions` (timestamps on)
and the `toJSONPlugin` (from `server/src/utils/mongooseHelpers.ts`) so API
responses consistently return `id` instead of `_id` and never leak `__v`.
Written once, applied everywhere - see CLAUDE.md section 5.

All models live in `server/src/models/`, one file per collection, re-exported
from `server/src/models/index.ts`.

## Collections

### User (`User.model.ts`)
Holds both customers and the single admin account (`role: 'customer' | 'admin'`
- CLAUDE.md section 10, no RBAC in v1). `passwordHash` is `select: false` so it's
never returned by default. `refreshTokenVersion` lets all outstanding
refresh tokens be invalidated at once (password change, forced logout).
**Indexes:** unique `email`, unique `phone`.

### Address (`Address.model.ts`)
A customer's *saved, reusable* address only. One-off checkout addresses the
customer chooses not to save are never written here (CLAUDE.md section 26/27) -
they exist only as the snapshot on the Order. **Index:** `user`.

### Category (`Category.model.ts`)
Fully admin-managed, never hardcoded. **Index:** unique `slug`, plus
`{isActive, sortOrder}` for the storefront category list query.

### Product (`Product.model.ts`)
Product-level info only - no price/stock here. `variantGroups` declares
which attribute groups this product uses and their allowed values (e.g.
`{ name: "Size", values: ["Single","Queen","King"] }`), admin-defined per
product rather than fixed to Size/Color (CLAUDE.md section 11).
`startingPrice` is a **denormalized cache** of the lowest active variant
price - it exists purely so shop/category list pages don't have to join
every variant of every listed product; ProductVariant remains the source
of truth and this field is recomputed by the variant service whenever a
variant changes (built in Phase 4).
**Indexes:** unique `slug`, `{category, isActive}`, and a text index on
`name`/`description`/`tags` for search.

### ProductVariant (`ProductVariant.model.ts`)
The actual sellable unit. Kept as its **own collection** rather than
embedded in Product because stock updates happen at high frequency (every
order) and must be atomic - embedding would force a whole-Product rewrite
(and touch sibling variants) for a single stock decrement. Also needs its
own unique, independently-indexed SKU for fast checkout-time lookup.
`attributes` is a flexible `{group, value}[]` array (not fixed Size/Color
fields) so any variant-group combination is representable.
**Indexes:** unique `sku`, `{product, isActive}`, `stock` (for low-stock
queries).

### Deal (`Deal.model.ts`)
Admin-managed promotions targeting products or categories.
**Index:** `{isActive, startDate, endDate}`.

### Order (`Order.model.ts`)
The most important snapshot-heavy model. `items[]` stores a full copy of
each line (name, image, attributes, SKU, unit price, weight) at time of
purchase - never a live join to Product/ProductVariant - so historical
orders stay accurate even after the admin edits or deletes the product
(CLAUDE.md section 42). `shippingAddress` is likewise a snapshot, not a reference
to the customer's saved Address, so editing a saved address never rewrites
past orders. `orderStatus` and `paymentStatus` are two independent enum
fields (CLAUDE.md section 16, DOCS/ORDERS.md) - never combined. `statusHistory[]`
gives an audit trail for the tracking timeline UI (Phase 11).
**Indexes:** unique `orderNumber`, `{user, createdAt}`, `orderStatus`,
`paymentStatus`.

### PaymentMethod (`PaymentMethod.model.ts`)
Admin-configured methods (COD, Bank Transfer, Easypaisa, JazzCash) with
account details customers see at checkout. **Index:** `{isActive, sortOrder}`.

### PaymentVerification (`PaymentVerification.model.ts`)
One per order (unique `order` reference) - customer-submitted transaction
ID **and** screenshot for manual admin verification. No automatic
verification anywhere in the system (CLAUDE.md section 32/33).
**Indexes:** unique `order`, `status`.

### ShippingRule (`ShippingRule.model.ts`) + ShippingSettings (`ShippingSettings.model.ts`)
Split into two models because they answer two different questions: a
`ShippingRule` is a per-city override; `ShippingSettings` is the one
store-wide default used when no city rule matches. Resolution order
(enforced by the shipping service, Phase 6): city rule if active, else
`ShippingSettings.defaultCharge` (CLAUDE.md section 28). `ShippingRule.city` is
stored lowercase/trimmed for case-insensitive lookup. **Index:** unique
`city` on ShippingRule.

### Review (`Review.model.ts`) + ReviewPrompt (`ReviewPrompt.model.ts`)
`Review` requires a `product` + `user` + `order` - only a customer with a
qualifying purchase can review, and the review is permanently tied to the
order that qualified it (CLAUDE.md section 38). A compound unique index on
`{user, product, order}` prevents duplicate reviews for the same purchase.
`ReviewPrompt` is a **separate** small collection that persists whether a
customer dismissed the post-purchase review prompt for a specific
product/order ("Don't Ask Me Again" - CLAUDE.md section 39). Without this
collection the prompt would have nowhere durable to remember a dismissal
and would keep resurfacing.

### HeroSlide (`HeroSlide.model.ts`)
Admin-managed homepage hero slider; separate desktop/mobile images since
it's a full-bleed visual needing different crops per breakpoint.
**Index:** `{isActive, sortOrder}`.

### AnnouncementBar (`AnnouncementBar.model.ts`)
Admin-managed top bar message (e.g. "Free Delivery Across Pakistan").
Modeled as a normal collection, not a hardcoded singleton - "only one
active at a time" (if desired) is a service-layer rule (Phase 12), not a
schema constraint.

## Deliberately not modeled yet

**Cart** has no model in Phase 2 - it's explicitly built in Phase 7 (Cart &
Checkout Backend) alongside the checkout validation logic that gives it
meaning. Adding it earlier would mean guessing at shape before the checkout
flow that drives it is designed.

## Conventions for every new model going forward

- `baseSchemaOptions` (timestamps) + `schema.plugin(toJSONPlugin)` - always.
- Add every field-level index inline on the schema, not as an afterthought
  migration.
- Any field that must never be trusted from the client at write time
  (price, stock, status, totals) is recalculated server-side in the
  service layer, never taken from `req.body` directly - see CLAUDE.md section 67.

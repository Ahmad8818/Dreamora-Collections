# VARIANT SYSTEM

The dynamic variant system — how admin-defined variant groups work, how a
sellable variant is validated and normalized, SKU rules, price/stock/weight
per variant, and combination uniqueness. Implemented in Phase 4 (backend).

Related: `DOCS/PRODUCT_SYSTEM.md`, `DOCS/INVENTORY.md`, `DOCS/DATABASE.md`.
Code: `server/src/models/ProductVariant.model.ts`,
`server/src/services/variant.service.ts`,
`packages/shared/src/validations/catalog.validation.ts`.

---

## 1. Why "dynamic" variants

Variants are **not** hardcoded to Size/Color. Each product declares its own
`variantGroups` (CLAUDE.md §12) — for example one product uses
`Size + Color`, another uses `Material + Design + Size`. A group is
`{ name, values[] }`:

```json
"variantGroups": [
  { "name": "Size",  "values": ["Single", "Double", "King"] },
  { "name": "Color", "values": ["Ivory", "Navy"] }
]
```

Constraints (enforced by the shared Zod schema): **max 6 groups**, group names
unique, values unique within a group.

A **ProductVariant** is one concrete, sellable combination — e.g.
`Size: King, Color: Navy` — with its own SKU, price, stock, and weight. The
frontend can only ever select among the combinations the backend defines and
validates; it can never invent one.

## 2. Why a separate collection (not embedded)

`ProductVariant` is its own collection referencing `Product`, not an embedded
subdocument, because:

- Stock changes on **every order** and must be an atomic single-document
  update; embedding would force a rewrite of the whole product doc (and all
  its sibling variants) for one stock decrement.
- Variants need independent **unique SKUs** and independent indexing for fast
  checkout lookup.

See `DOCS/DATABASE.md` for the full rationale.

---

## 3. Variant fields

| Field | Type | Rules |
|---|---|---|
| `product` | ObjectId → Product | required; must exist |
| `sku` | string | unique, uppercased; auto-generated if omitted (see §6) |
| `attributes` | `[{ group, value }]` | required, ≥1; validated + normalized against the product's groups (see §4) |
| `price` | number | required, ≥ 0 (PKR) |
| `compareAtPrice` | number \| null | optional; if set, **must be strictly greater than `price`** |
| `stock` | number | required, ≥ 0, default `0` |
| `lowStockThreshold` | number | default `5` (see `DOCS/INVENTORY.md`) |
| `weightKg` | number | required, ≥ 0 (stored for future courier use; no courier API in v1) |
| `images` | string[] | optional variant-specific Cloudinary URLs |
| `isActive` | boolean | default `true`; only active variants count toward `startingPrice` and public display |

**Indexes:** `sku` unique; `{ product: 1, isActive: 1 }`; `{ stock: 1 }` (for
low-stock queries).

---

## 4. Attribute validation & normalization

Every variant write runs `validateAndNormalizeAttributes` against the owning
product's current `variantGroups`:

1. The product must declare at least one group, else `400` (*"Define at least
   one variant group on the product before adding variants."*).
2. **Exactly one value per group** — `attributes.length` must equal the number
   of groups, else `400` listing the expected groups.
3. Each `group` must be one the product declares (case-insensitive match), else
   `400`.
4. No group may be supplied twice, else `400`.
5. Each `value` must be one the group allows (case-insensitive), else `400`
   listing the allowed values.
6. **Canonical casing:** the stored `{ group, value }` uses the product's
   declared casing, not the submitted casing — so `{ size, king }` is persisted
   as `{ "Size", "King" }`. This makes duplicate detection and display reliable.

## 5. Combination uniqueness

Two variants of the same product may not share the same attribute combination.
`combinationKey` builds an **order-independent, case-insensitive** key
(`color=navy|size=king`), so `Size:King,Color:Navy` and `Color:Navy,Size:King`
collide. A duplicate is rejected with `409` (*"A variant with this exact
combination of options already exists for this product."*). On update, the
variant being edited is excluded from the check.

## 6. SKU generation

If the admin doesn't supply a SKU, one is generated from the product name plus
the attribute values, slugified and uppercased (e.g.
`EGYPTIAN-COTTON-BEDSHEET-KING-NAVY`). If that string already exists, a numeric
suffix is appended (`-2`, `-3`, …) until unique. An explicitly supplied SKU
must be unique as-is, else `409`.

## 7. Price invariant

`compareAtPrice` (the struck-through "was" price) must be **strictly greater
than** `price`. This is checked by the shared Zod schema on create and
re-checked server-side on the **merged** state during a partial update (so
editing only one side of the pair can't produce an invalid combination). All
prices are server-authoritative — a client-submitted price is stored as given
by the admin, but never trusted for order math (recomputed at checkout, Phase
7).

## 8. `startingPrice` recompute

After every variant **create, update, and delete**, the service calls
`recomputeProductStartingPrice(productId)`, which sets the product's
`startingPrice` to the lowest **active** variant price (or `null` if none).
Detail in `DOCS/PRODUCT_SYSTEM.md` §3.

## 9. Important behavior: variantGroups are not retroactive

Changing a product's `variantGroups` **does not** retroactively re-validate or
migrate variants that already exist. Existing variants keep their stored
attributes; only **new or edited** variants are validated against the product's
*current* groups at write time. If an admin removes or renames a group, stale
variants remain until individually edited or deleted — this is deliberate (a
bulk retroactive rewrite would be surprising and lossy), and is the admin's
responsibility to reconcile in the Phase 5 UI.

---

## 10. Endpoints (admin only)

All under `/api/admin/variants`, guarded by the admin auth middleware:

- `GET /?productId=<id>` — list a product's variants (always product-scoped)
- `POST /` — create (validates attributes, combination, SKU, price invariant)
- `PATCH /:id` — partial update (re-validates whatever changed on merged state)
- `DELETE /:id` — delete (then recompute startingPrice)

Public consumers never hit these — they receive **active** variants embedded in
the public product detail (`GET /api/products/:slug`). Full request/response
shapes: `DOCS/API_DOCUMENTATION.md`.

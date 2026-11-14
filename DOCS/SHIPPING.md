# SHIPPING

How Dreamora resolves the delivery charge for an order: one store-wide
default, optional per-city overrides, and the rule that **the server is the
sole authority** on the amount that ends up in an order total. Built in
Phase 6 (backend + admin UI). See CLAUDE.md §14.

---

## 1. Model

Two small collections, deliberately separate because they answer two
different questions (DATABASE.md, CLAUDE.md §7):

### `ShippingSettings` — the store default (singleton)
| Field | Type | Rules |
|---|---|---|
| `defaultCharge` | number | required, `min 0`, model default `200` |

There is only ever **one** `ShippingSettings` document. The service enforces
this via `findOneAndUpdate({}, …, { upsert: true })` rather than a hardcoded
fixed `_id`, so it stays a normal Mongoose collection. If none exists yet, a
read creates it with the model default (`Rs. 200`).

### `ShippingRule` — per-city overrides
| Field | Type | Rules |
|---|---|---|
| `city` | string | required, **stored lowercase + trimmed**, `unique` index |
| `charge` | number | required, `min 0` |
| `isActive` | boolean | default `true` |

`city` is lowercased/trimmed both by the shared Zod schema and by the model,
so lookups are case-insensitive **without** a MongoDB collation config, and
the stored form always matches what a quote query normalizes to. The unique
index is the hard backstop behind the service's friendly duplicate check.

Charge bounds (`0 … 1,000,000`) live in the shared `chargeSchema` so the
admin form and the server reject the same out-of-range values.

---

## 2. Resolution order (the only place the charge is decided)

`resolveShippingCharge(city?)` in `server/src/services/shipping.service.ts`
is the single source of truth:

1. If a `city` is supplied **and** an `isActive` rule exists for it → use that
   rule's `charge`.
2. Otherwise → use `ShippingSettings.defaultCharge`.

A **paused** (`isActive: false`) city rule is ignored and the city falls back
to the default — pausing is how the admin temporarily disables an override
without deleting it.

It returns a `ShippingQuote`:

```ts
{ city: string | null,   // the resolved city, or null when none was supplied
  charge: number,        // the amount to use, in PKR
  isDefault: boolean }   // true when no active city rule matched
```

This function is consumed by the public quote endpoint now and will be called
again by checkout/order-creation in Phase 7. **The client never sends a
shipping amount that the server trusts** — checkout will recompute it here
from the delivery city, per CLAUDE.md §14. The public quote is display-only.

---

## 3. API

### Public
| Method | Path | Query | Notes |
|---|---|---|---|
| GET | `/api/shipping/quote` | `city?` | returns `{ city, charge, isDefault }`; `city` optional → default charge |

`city` is optional so the storefront can show a shipping figure before the
customer has picked a city (and an unknown city simply resolves to the
default, never an error).

### Admin — `/api/admin/shipping` (guarded: `authenticate` + `authorizeRoles('admin')`)
| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/settings` | - | the singleton (created with the default if absent) |
| PATCH | `/settings` | `{ defaultCharge }` | upserts the singleton |
| GET | `/rules` | - | all city rules, sorted by `city` |
| POST | `/rules` | `{ city, charge, isActive? }` | `409` if a rule for that city already exists |
| PATCH | `/rules/:id` | partial of create body | `404` if missing; `409` if the new city collides with another rule |
| DELETE | `/rules/:id` | - | `404` if missing |

Errors: creating or renaming a rule onto a city that already has one returns
`409` with a readable message (`A shipping rule for "<city>" already exists.`);
the collision check on update excludes the row being edited (`_id: { $ne: id }`).

---

## 4. Admin UI (Phase 6)

`admin/src/features/shipping/ShippingPage.tsx` (route `/shipping`, in the
sidebar as **Shipping**). Two panels:

- **Default charge** — a small form bound to the singleton; Save is disabled
  until the field is dirty and re-baselines after a successful save (RHF
  `reset(values)`), so it disables again until the next real edit.
- **City-specific charges** — a table of rules (city, charge via `formatPKR`,
  Active/Paused `StatusPill`, edit/delete actions), a "New city rule" modal
  form (shared `createShippingRuleSchema`), and a `ConfirmDialog` on delete.
  The duplicate-city `409` surfaces as a toast; deleting a rule reverts that
  city to the default charge (explained in the confirm copy). An `EmptyState`
  invites the first rule when none exist.

All amounts render through the shared `formatPKR` util so PKR formatting is
identical across admin and storefront.

---

## 5. Out of scope in v1 (CLAUDE.md §14, §25)

- **No courier API** — charges are set manually by the admin. `weightKg` is
  still stored per variant (Phase 4) for future courier integration, but is
  not used in the v1 charge calculation.
- **No free-shipping threshold** — one default plus per-city overrides is the
  whole model.
- Applying the resolved charge to a real order total happens at
  checkout/order creation in **Phase 7**; this phase only configures and
  exposes the rule.

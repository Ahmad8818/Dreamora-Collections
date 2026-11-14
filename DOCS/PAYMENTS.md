# PAYMENTS

Two parts, built in two phases:

- **Payment-method configuration** (this file, **Phase 6**) — how the admin
  sets up the methods a customer can pay with, and how they are exposed to the
  storefront.
- **Manual payment verification** (the transaction-ID + screenshot flow, and
  the admin verify/reject actions) — deferred to **Phase 10**, alongside
  orders. This file notes where it hooks in but does **not** implement it.

See CLAUDE.md §15.

---

## 1. Method types

Four fixed types (`PAYMENT_METHOD_TYPE` in `packages/shared`):

| Type | Verification | Account details |
|---|---|---|
| `COD` | none — order is `PENDING` at creation | none |
| `BANK_TRANSFER` | manual (Phase 10) | required (see §3) |
| `EASYPAISA` | manual (Phase 10) | required (see §3) |
| `JAZZCASH` | manual (Phase 10) | required (see §3) |

The three non-COD types are the **manual methods** (`MANUAL_PAYMENT_METHOD_TYPES`).
`paymentRequiresVerification(type)` is `true` for everything except COD. That
distinction drives the Phase 10 verification flow; in Phase 6 it only decides
whether account details are required (§3).

---

## 2. Model & the one-per-type rule

`PaymentMethod` (DATABASE.md):

| Field | Type | Notes |
|---|---|---|
| `type` | enum | one of the four above; **set on create, never changed** |
| `label` | string | required, 2–60 chars (what the customer sees) |
| `accountTitle` | string? | ≤120 |
| `accountNumber` | string? | ≤120 |
| `iban` | string? | ≤120 |
| `qrImage` | string? | Cloudinary `secure_url` (folder `payment`) |
| `instructions` | string? | ≤1000 |
| `isActive` | boolean | default `true` |
| `sortOrder` | number | default `0`; controls display order |

**One config per type (v1).** The service refuses to create a second method
of a type that already exists (`409` — *"A `<type>` payment method already
exists. Edit the existing one instead."*). Because `type` also defines the
method's verification semantics, it is **immutable**: the update schema does
not accept it, so a method can never change type after creation — you edit the
existing one or delete it and add another.

---

## 3. The "a manual method must be payable" rule

A manual method with no way to actually pay it is useless to a customer, so
**every manual method must carry at least one of**: `accountNumber`, `iban`,
`qrImage`, or `instructions`. COD carries none and is exempt.

This is the shared refine `manualMethodIsPayable` (+ `PAYABLE_MESSAGE`) in
`packages/shared`, used in three places from one definition:

- the admin form (client-side UX validation),
- `createPaymentMethodSchema` (server, on create),
- the **service** on update — because a PATCH may omit `type` and the details
  it doesn't touch, `updatePaymentMethod` re-checks the rule against the
  **merged** document, so a PATCH that would clear the last remaining payable
  detail is rejected (`400`, message pinned to the `accountNumber` field).

---

## 4. API

### Public — `/api/payment-methods`
| Method | Path | Notes |
|---|---|---|
| GET | `/` | **active** methods only, sorted by `sortOrder`, then `label` |

This intentionally exposes account details (account number/IBAN/QR/instructions)
— the customer needs them to pay. It is read-only; there is no public write.

### Admin — `/api/admin/payment-methods` (guarded: `authenticate` + `authorizeRoles('admin')`)
| Method | Path | Body | Notes |
|---|---|---|---|
| GET | `/` | - | **all** methods (active + inactive), sorted |
| POST | `/` | `{ type, label, accountTitle?, accountNumber?, iban?, qrImage?, instructions?, isActive?, sortOrder? }` | `409` if the type already exists; `400` if a manual method isn't payable |
| PATCH | `/reorder` | `{ items: [{ id, sortOrder }] }` | bulk display-order update; **declared before `/:id`** |
| GET | `/:id` | - | one method (`404` if missing) |
| PATCH | `/:id` | partial of create body **minus `type`** | `404` if missing; `type` ignored/immutable; re-checks payable rule on merged doc |
| DELETE | `/:id` | - | `404` if missing |

---

## 5. Admin UI (Phase 6)

`admin/src/features/payments/PaymentMethodsPage.tsx` (route `/payment-methods`,
sidebar **Payment Methods**):

- A card per configured method showing label, type, active pill, the payable
  details (or "No details needed" for COD), and edit/delete/reorder controls.
- "New method" opens a modal whose **type select only offers types not yet
  configured** (the one-per-type rule, mirrored client-side); when all four
  exist the button is disabled with an explanatory note.
- The form shows the account-detail fieldset **only for manual types**; the
  shared payable refine blocks an empty manual submit before it ever reaches
  the server.
- Editing shows the type as read-only ("cannot be changed").
- Reorder uses up/down controls (boundary buttons disabled) → `/reorder`.
- QR images upload via the shared `ImageUploader` to Cloudinary folder
  `payment`.

---

## 6. Manual verification flow — **Phase 10 (not built here)**

When a customer pays with a manual method at checkout, they submit a
transaction/reference ID **and** a screenshot, and the order enters
`VERIFICATION_PENDING` until the admin manually verifies or rejects it. That
flow — the `PaymentVerification` records, the customer submission UI, and the
admin verify/reject actions — is **Phase 10**, tracked against the separate
`Order.paymentStatus` field (ORDERS.md). No automatic payment verification is
ever implied (CLAUDE.md §15, §25). Phase 6 only configures *which* methods
exist and *what account details* they show.

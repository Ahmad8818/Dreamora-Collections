/**
 * Saved customer address (the `Address` collection). Mirrors the API's
 * post-`toJSON` shape (`id` string, ISO date strings), NOT the raw Mongoose
 * document. A customer may keep several addresses and mark one default; the
 * default is offered first at checkout. Distinct from the order's
 * `ShippingAddressSnapshot`, which is a frozen copy taken at purchase time and
 * never a live reference to this record (CLAUDE.md §7). See DOCS/ORDERS.md.
 */
export interface Address {
  id: string;
  /** ObjectId string of the owning customer. */
  user: string;
  /** Optional friendly label ("Home", "Office"). */
  label?: string;
  fullName: string;
  phone: string;
  houseNo: string;
  street: string;
  city: string;
  province: string;
  postalCode?: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

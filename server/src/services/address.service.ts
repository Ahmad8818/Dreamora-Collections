import type { CreateAddressInput, UpdateAddressInput } from '@dreamora/shared';
import { Address } from '../models/Address.model.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Saved-address business logic (CLAUDE.md §27). Every operation is
 * OWNERSHIP-SCOPED — a customer can only ever read or mutate their own
 * addresses (a foreign id resolves to 404, never leaking existence). These
 * saved addresses are a convenience for checkout; the order itself always
 * stores an independent snapshot (Order.shippingAddress), so editing or
 * deleting a saved address never rewrites a past order (CLAUDE.md §7).
 *
 * Default handling is centralized here (never trusted from the client):
 *  - the customer's FIRST address is always the default,
 *  - marking an address default unsets the default flag on all their others,
 *  - deleting the default promotes the most-recently-updated remaining address
 *    so the customer always has exactly one default while they have any address.
 */

/** Default first, then most-recently-updated — the order the checkout uses. */
const ADDRESS_SORT = { isDefault: -1, updatedAt: -1 } as const;

export async function listMyAddresses(userId: string) {
  return Address.find({ user: userId }).sort(ADDRESS_SORT).lean();
}

/** Unset the default flag on every OTHER address of this user. */
async function clearOtherDefaults(userId: string, keepId: unknown): Promise<void> {
  await Address.updateMany(
    { user: userId, _id: { $ne: keepId } },
    { $set: { isDefault: false } },
  );
}

export async function createAddress(userId: string, input: CreateAddressInput) {
  // The first address a customer saves is always their default; after that we
  // honor the requested flag.
  const existingCount = await Address.countDocuments({ user: userId });
  const makeDefault = existingCount === 0 ? true : input.isDefault === true;

  const address = await Address.create({
    user: userId,
    label: input.label,
    fullName: input.fullName,
    phone: input.phone,
    houseNo: input.houseNo,
    street: input.street,
    city: input.city,
    province: input.province,
    postalCode: input.postalCode,
    isDefault: makeDefault,
  });

  if (makeDefault) await clearOtherDefaults(userId, address._id);
  return address.toJSON();
}

export async function updateAddress(userId: string, id: string, input: UpdateAddressInput) {
  const address = await Address.findOne({ _id: id, user: userId });
  if (!address) throw ApiError.notFound('Address not found.');

  if (input.label !== undefined) address.label = input.label;
  if (input.fullName !== undefined) address.fullName = input.fullName;
  if (input.phone !== undefined) address.phone = input.phone;
  if (input.houseNo !== undefined) address.houseNo = input.houseNo;
  if (input.street !== undefined) address.street = input.street;
  if (input.city !== undefined) address.city = input.city;
  if (input.province !== undefined) address.province = input.province;
  if (input.postalCode !== undefined) address.postalCode = input.postalCode;
  // Promoting to default is honored here; demoting is only ever done by
  // promoting a DIFFERENT address (via this flag or setDefaultAddress), so a
  // customer can never accidentally end up with no default.
  if (input.isDefault === true) address.isDefault = true;

  await address.save();
  if (address.isDefault) await clearOtherDefaults(userId, address._id);
  return address.toJSON();
}

export async function setDefaultAddress(userId: string, id: string) {
  const address = await Address.findOne({ _id: id, user: userId });
  if (!address) throw ApiError.notFound('Address not found.');
  address.isDefault = true;
  await address.save();
  await clearOtherDefaults(userId, address._id);
  return address.toJSON();
}

export async function removeAddress(userId: string, id: string): Promise<void> {
  const address = await Address.findOne({ _id: id, user: userId });
  if (!address) throw ApiError.notFound('Address not found.');

  const wasDefault = address.isDefault;
  await address.deleteOne();

  // Keep a default around: if we just removed it, promote the next address.
  if (wasDefault) {
    const next = await Address.findOne({ user: userId }).sort({ updatedAt: -1 });
    if (next) {
      next.isDefault = true;
      await next.save();
    }
  }
}

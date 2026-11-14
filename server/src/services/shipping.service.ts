import type {
  UpdateShippingSettingsInput,
  CreateShippingRuleInput,
  UpdateShippingRuleInput,
  ShippingQuote,
} from '@dreamora/shared';
import { ShippingSettings } from '../models/ShippingSettings.model.js';
import { ShippingRule } from '../models/ShippingRule.model.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Shipping business logic (CLAUDE.md §14). One store-wide default charge plus
 * optional per-city overrides. `resolveShippingCharge` is the SOLE authority
 * on the amount used in order totals — the client never supplies it — and is
 * consumed here for the public quote and, from Phase 7, by checkout.
 *
 * Resolution order: an ACTIVE rule for the city, else the store default.
 */

const RULE_SORT = { city: 1 } as const;

// ── Store default (singleton) ─────────────────────────────────────────────

/** Read the singleton settings, creating it with the model default if absent. */
export async function getShippingSettings() {
  const existing = await ShippingSettings.findOne().lean();
  if (existing) return existing;
  const created = await ShippingSettings.create({});
  return created.toJSON();
}

export async function updateShippingSettings(input: UpdateShippingSettingsInput) {
  // Upsert keeps this a true singleton: at most one document ever exists.
  const updated = await ShippingSettings.findOneAndUpdate(
    {},
    { $set: { defaultCharge: input.defaultCharge } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
  return updated.toJSON();
}

// ── Per-city rules ──────────────────────────────────────────────────────────

export async function listShippingRules() {
  return ShippingRule.find({}).sort(RULE_SORT).lean();
}

export async function createShippingRule(input: CreateShippingRuleInput) {
  // City is already trimmed/lowercased by the shared schema; enforce one rule
  // per city so resolution is unambiguous.
  if (await ShippingRule.exists({ city: input.city })) {
    throw ApiError.conflict(`A shipping rule for "${input.city}" already exists.`);
  }
  const rule = await ShippingRule.create({
    city: input.city,
    charge: input.charge,
    isActive: input.isActive ?? true,
  });
  return rule.toJSON();
}

export async function updateShippingRule(id: string, input: UpdateShippingRuleInput) {
  const rule = await ShippingRule.findById(id);
  if (!rule) throw ApiError.notFound('Shipping rule not found.');

  if (input.city && input.city !== rule.city) {
    if (await ShippingRule.exists({ city: input.city, _id: { $ne: id } })) {
      throw ApiError.conflict(`A shipping rule for "${input.city}" already exists.`);
    }
    rule.city = input.city;
  }
  if (input.charge !== undefined) rule.charge = input.charge;
  if (input.isActive !== undefined) rule.isActive = input.isActive;

  await rule.save();
  return rule.toJSON();
}

export async function deleteShippingRule(id: string) {
  const rule = await ShippingRule.findById(id);
  if (!rule) throw ApiError.notFound('Shipping rule not found.');
  await rule.deleteOne();
}

// ── Resolution (the authority) ────────────────────────────────────────────

/**
 * Resolve the shipping charge for a (possibly absent) city. An active
 * city rule wins; otherwise the store default is used. Returns the amount plus
 * whether the default was applied, so callers can show "standard shipping".
 */
export async function resolveShippingCharge(city?: string): Promise<ShippingQuote> {
  const settings = await getShippingSettings();
  const normalized = city?.trim().toLowerCase() || null;

  if (normalized) {
    const rule = await ShippingRule.findOne({ city: normalized, isActive: true }).lean();
    if (rule) return { city: normalized, charge: rule.charge, isDefault: false };
  }
  return { city: normalized, charge: settings.defaultCharge, isDefault: true };
}

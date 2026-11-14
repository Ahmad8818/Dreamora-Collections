import type {
  ValidateCartInput,
  ValidatedCart,
  ValidatedCartLine,
  CartLineIssue,
} from '@dreamora/shared';
import { computeLineTotal, computeSubtotal, computeOrderTotal } from '@dreamora/shared';
import { ProductVariant } from '../models/ProductVariant.model.js';
import { Product } from '../models/Product.model.js';
import { resolveShippingCharge } from './shipping.service.js';

/**
 * Stateless cart pricing/validation (CLAUDE.md §2, §13). The client owns the
 * cart; this service NEVER stores anything and NEVER reserves stock. It
 * re-prices every line from the database (the server is the sole authority on
 * price and availability — CLAUDE.md §9) and reports problems PER LINE rather
 * than failing the whole request, so the storefront cart page can render
 * exactly what changed (out of stock, quantity reduced, item removed).
 */

/**
 * Sum duplicate variant lines so a variant appearing twice becomes one line.
 * A `Map` preserves first-insertion order, so iterating it later keeps the
 * client's original line order.
 */
function mergeLines(items: ValidateCartInput['items']): Map<string, number> {
  const merged = new Map<string, number>();
  for (const { variantId, quantity } of items) {
    merged.set(variantId, (merged.get(variantId) ?? 0) + quantity);
  }
  return merged;
}

export async function validateCart(input: ValidateCartInput): Promise<ValidatedCart> {
  const merged = mergeLines(input.items);
  const variantIds = [...merged.keys()];

  const variants = await ProductVariant.find({ _id: { $in: variantIds } }).lean();
  const variantMap = new Map(variants.map((v) => [String(v._id), v]));

  const productIds = [...new Set(variants.map((v) => String(v.product)))];
  const products = await Product.find({ _id: { $in: productIds } })
    .select('name images isActive slug')
    .lean();
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const lines: ValidatedCartLine[] = [];

  for (const [variantId, requestedQty] of merged) {
    const variant = variantMap.get(variantId);
    const product = variant ? productMap.get(String(variant.product)) : undefined;

    // A line is purchasable only if the variant exists + is active AND its
    // product exists + is active. Anything else comes back flagged, never a 400.
    const purchasable = !!variant && variant.isActive && !!product && product.isActive;

    if (!variant || !product || !purchasable) {
      lines.push({
        variantId,
        productId: variant ? String(variant.product) : '',
        slug: product?.slug ?? '',
        productName: product?.name ?? 'This item',
        productImage: variant?.images?.[0] ?? product?.images?.[0],
        sku: variant?.sku ?? '',
        attributes: (variant?.attributes ?? []).map((a) => ({ group: a.group, value: a.value })),
        unitPrice: variant?.price ?? 0,
        requestedQty,
        maxAvailable: 0,
        effectiveQty: 0,
        lineTotal: 0,
        available: false,
        quantityAdjusted: false,
        issue: 'unavailable',
      });
      continue;
    }

    const maxAvailable = variant.stock;
    const available = maxAvailable >= 1;
    const effectiveQty = Math.min(requestedQty, maxAvailable);
    const quantityAdjusted = available && requestedQty > maxAvailable;

    let issue: CartLineIssue | null = null;
    if (!available) issue = 'out_of_stock';
    else if (quantityAdjusted) issue = 'limited_stock';

    lines.push({
      variantId,
      productId: String(variant.product),
      slug: product.slug,
      productName: product.name,
      productImage: variant.images?.[0] ?? product.images?.[0],
      sku: variant.sku,
      attributes: variant.attributes.map((a) => ({ group: a.group, value: a.value })),
      unitPrice: variant.price,
      requestedQty,
      maxAvailable,
      effectiveQty,
      lineTotal: computeLineTotal(variant.price, effectiveQty),
      available,
      quantityAdjusted,
      issue,
    });
  }

  const subtotal = computeSubtotal(
    lines.filter((line) => line.available).map((line) => line.lineTotal),
  );
  const shipping = await resolveShippingCharge(input.city);
  const estimatedTotal = computeOrderTotal({
    subtotal,
    shippingCharge: shipping.charge,
    discountAmount: 0,
  });

  return {
    lines,
    subtotal,
    shipping,
    estimatedTotal,
    hasUnavailableItems: lines.some((line) => !line.available),
    hasAdjustments: lines.some((line) => line.quantityAdjusted),
  };
}

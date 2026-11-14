import clsx from 'clsx';
import type { ProductVariant, VariantGroup } from '@dreamora/shared';

/**
 * Dynamic variant picker (CLAUDE.md §12 — variant groups are admin-defined,
 * never hardcoded to Size/Color). Renders one selector per `variantGroups[]`
 * value and resolves the selection against the product's ACTIVE `variants[]`.
 *
 * Fully controlled: the parent owns `selected` and derives the resolved
 * variant. For each option we compute, from real data:
 *   - whether any variant matches it combined with the other current choices
 *     (dead combinations are disabled — the frontend never invents a combo);
 *   - whether any such matching variant is in stock (else it's marked sold out).
 */

/** Map a variant's attributes to `{ group: value }`. */
function attrMap(v: ProductVariant): Record<string, string> {
  const m: Record<string, string> = {};
  for (const a of v.attributes) m[a.group] = a.value;
  return m;
}

/** True when a variant satisfies every group/value pair in `sel`. */
function matches(v: ProductVariant, sel: Record<string, string>): boolean {
  const m = attrMap(v);
  return Object.entries(sel).every(([g, val]) => m[g] === val);
}

export function VariantPicker({
  groups,
  variants,
  selected,
  onChange,
}: {
  groups: VariantGroup[];
  variants: ProductVariant[];
  selected: Record<string, string>;
  onChange: (group: string, value: string) => void;
}) {
  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.name}>
          <div className="mb-2 flex items-center gap-2">
            <span className="text-sm font-medium text-charcoal">{group.name}</span>
            {selected[group.name] && (
              <span className="text-sm text-charcoal/50">— {selected[group.name]}</span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {group.values.map((value) => {
              // Candidate = current selection with this group's value overridden.
              const candidate = { ...selected, [group.name]: value };
              const hasVariant = variants.some((v) => matches(v, candidate));
              const hasStock = variants.some((v) => matches(v, candidate) && v.stock > 0);
              const isSelected = selected[group.name] === value;

              return (
                <button
                  key={value}
                  type="button"
                  disabled={!hasVariant}
                  onClick={() => onChange(group.name, value)}
                  aria-pressed={isSelected}
                  className={clsx(
                    'relative rounded-md border px-4 py-2 text-sm font-medium transition-colors',
                    isSelected
                      ? 'border-gold bg-gold/10 text-navy'
                      : 'border-navy/20 bg-white text-charcoal hover:border-navy/40',
                    !hasVariant && 'cursor-not-allowed opacity-40',
                    hasVariant && !hasStock && !isSelected && 'text-charcoal/50',
                  )}
                >
                  {value}
                  {hasVariant && !hasStock && (
                    <span className="ml-1.5 text-[11px] text-charcoal/40">(sold out)</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

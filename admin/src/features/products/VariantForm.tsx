import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createVariantSchema } from '@dreamora/shared';
import type { CreateVariantInput, ProductVariant, UpdateVariantInput, VariantGroup } from '@dreamora/shared';
import { useCreateVariant, useUpdateVariant } from '@/hooks/useVariantsApi';
import { normalizeApiError } from '@/lib/apiError';
import { FormField } from '@/components/common/FormField';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { Button } from '@/components/common/Button';
import { ImageUploader } from '@/components/common/ImageUploader';

/**
 * Create/edit form for a sellable variant, rendered in a Modal by VariantsPanel.
 *
 * Attributes are NOT free-form: one Select is rendered per the product's saved
 * variant groups, its options limited to that group's declared values, so the
 * submitted combination always matches exactly what the backend expects (one
 * value per group). This is the frontend half of CLAUDE.md §12 — the client
 * only ever picks among combinations the product declared.
 *
 * The shared `createVariantSchema` validates both modes (it is the stricter
 * superset — an existing variant always has price/weight/attributes, so reusing
 * it avoids a resolver type union). `product` is seeded from the parent and
 * stripped from the PATCH payload on edit, since a variant never moves product.
 */
interface VariantFormProps {
  productId: string;
  variantGroups: VariantGroup[];
  variant?: ProductVariant;
  onDone: () => void;
  onCancel: () => void;
}

const toNumberOrUndefined = (value: string): number | undefined =>
  value === '' || value == null ? undefined : Number(value);
const toNumberOrNull = (value: string): number | null =>
  value === '' || value == null ? null : Number(value);

export function VariantForm({ productId, variantGroups, variant, onDone, onCancel }: VariantFormProps) {
  const isEdit = Boolean(variant);
  const createVariant = useCreateVariant();
  const updateVariant = useUpdateVariant();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateVariantInput>({
    resolver: zodResolver(createVariantSchema),
    defaultValues: {
      product: productId,
      sku: variant?.sku ?? undefined,
      attributes: variantGroups.map((group) => ({
        group: group.name,
        value:
          variant?.attributes.find((attr) => attr.group === group.name)?.value ??
          group.values[0] ??
          '',
      })),
      price: variant?.price,
      compareAtPrice: variant?.compareAtPrice ?? null,
      stock: variant?.stock ?? 0,
      lowStockThreshold: variant?.lowStockThreshold ?? 5,
      weightKg: variant?.weightKg,
      images: variant?.images ?? [],
      isActive: variant?.isActive ?? true,
    },
  });

  const attributes = watch('attributes') ?? [];
  const images = watch('images') ?? [];

  const attrValue = (groupName: string) =>
    attributes.find((attr) => attr.group === groupName)?.value ?? '';

  const setAttr = (groupName: string, value: string) => {
    const current = new Map(attributes.map((attr) => [attr.group, attr.value]));
    current.set(groupName, value);
    const next = variantGroups.map((group) => ({
      group: group.name,
      value: current.get(group.name) ?? group.values[0] ?? '',
    }));
    setValue('attributes', next, { shouldDirty: true });
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (variant) {
        // A variant never moves product, so `product` is omitted from the PATCH.
        const input: UpdateVariantInput = {
          sku: values.sku,
          attributes: values.attributes,
          price: values.price,
          compareAtPrice: values.compareAtPrice,
          stock: values.stock,
          lowStockThreshold: values.lowStockThreshold,
          weightKg: values.weightKg,
          images: values.images,
          isActive: values.isActive,
        };
        await updateVariant.mutateAsync({ id: variant.id, productId, input });
      } else {
        await createVariant.mutateAsync(values);
      }
      onDone();
    } catch (error) {
      const { fieldErrors } = normalizeApiError(error);
      for (const [field, message] of Object.entries(fieldErrors)) {
        setError(field as keyof CreateVariantInput, { message });
      }
      // The general message (duplicate combination / SKU, attribute errors) is
      // already shown by the mutation hook's toast.
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <input type="hidden" {...register('product')} />

      <div>
        <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-charcoal/55">Options</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {variantGroups.map((group) => (
            <FormField key={group.name} label={group.name} htmlFor={`attr-${group.name}`}>
              <Select
                id={`attr-${group.name}`}
                value={attrValue(group.name)}
                onChange={(event) => setAttr(group.name, event.target.value)}
              >
                {group.values.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </FormField>
          ))}
        </div>
        {errors.attributes?.message ? (
          <p className="mt-1 text-sm text-red-600">{errors.attributes.message}</p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          label="Price (PKR)"
          htmlFor="v-price"
          error={errors.price?.message}
          required
        >
          <Input
            id="v-price"
            type="number"
            min={0}
            step="0.01"
            invalid={Boolean(errors.price)}
            {...register('price', { setValueAs: toNumberOrUndefined })}
          />
        </FormField>
        <FormField
          label="Compare-at price (PKR)"
          htmlFor="v-compare"
          error={errors.compareAtPrice?.message}
          hint="Optional. The struck-through original price; must exceed the price."
        >
          <Input
            id="v-compare"
            type="number"
            min={0}
            step="0.01"
            invalid={Boolean(errors.compareAtPrice)}
            {...register('compareAtPrice', { setValueAs: toNumberOrNull })}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField label="Stock" htmlFor="v-stock" error={errors.stock?.message}>
          <Input
            id="v-stock"
            type="number"
            min={0}
            step="1"
            invalid={Boolean(errors.stock)}
            {...register('stock', { setValueAs: toNumberOrUndefined })}
          />
        </FormField>
        <FormField
          label="Low-stock alert at"
          htmlFor="v-threshold"
          error={errors.lowStockThreshold?.message}
        >
          <Input
            id="v-threshold"
            type="number"
            min={0}
            step="1"
            invalid={Boolean(errors.lowStockThreshold)}
            {...register('lowStockThreshold', { setValueAs: toNumberOrUndefined })}
          />
        </FormField>
        <FormField
          label="Weight (kg)"
          htmlFor="v-weight"
          error={errors.weightKg?.message}
          required
        >
          <Input
            id="v-weight"
            type="number"
            min={0}
            step="0.01"
            invalid={Boolean(errors.weightKg)}
            {...register('weightKg', { setValueAs: toNumberOrUndefined })}
          />
        </FormField>
      </div>

      <FormField
        label="SKU"
        htmlFor="v-sku"
        error={errors.sku?.message}
        hint="Leave blank to auto-generate a unique SKU."
      >
        <Input
          id="v-sku"
          placeholder="auto-generated"
          invalid={Boolean(errors.sku)}
          {...register('sku', {
            setValueAs: (value: string) =>
              typeof value === 'string' && value.trim() ? value.trim() : undefined,
          })}
        />
      </FormField>

      <FormField label="Variant images" hint="Optional. Up to 8 images specific to this variant.">
        <ImageUploader
          folder="variants"
          max={8}
          value={images}
          onChange={(next) => setValue('images', next, { shouldDirty: true })}
        />
      </FormField>

      <label className="flex items-center gap-2 text-sm text-charcoal">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-beige text-navy focus:ring-2 focus:ring-gold/60"
          {...register('isActive')}
        />
        Active (available for purchase)
      </label>

      <div className="flex items-center justify-end gap-2 border-t border-beige pt-4">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {isEdit ? 'Save variant' : 'Add variant'}
        </Button>
      </div>
    </form>
  );
}

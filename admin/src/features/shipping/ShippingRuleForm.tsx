import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createShippingRuleSchema } from '@dreamora/shared';
import type { ShippingRule, CreateShippingRuleInput } from '@dreamora/shared';
import { useCreateShippingRule, useUpdateShippingRule } from '@/hooks/useShippingApi';
import { normalizeApiError } from '@/lib/apiError';
import { FormField } from '@/components/common/FormField';
import { Input } from '@/components/common/Input';
import { Button } from '@/components/common/Button';

/**
 * Create/edit form for a per-city shipping rule, rendered inside a Modal by the
 * shipping page. Validates with the shared `createShippingRuleSchema` in both
 * modes (an edit always has a city + charge, so it is a safe superset). City is
 * lowercased server-side; a duplicate-city 409 is surfaced by the hook's toast.
 */
interface ShippingRuleFormProps {
  rule?: ShippingRule;
  onDone: () => void;
  onCancel: () => void;
}

export function ShippingRuleForm({ rule, onDone, onCancel }: ShippingRuleFormProps) {
  const isEdit = Boolean(rule);
  const createRule = useCreateShippingRule();
  const updateRule = useUpdateShippingRule();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateShippingRuleInput>({
    resolver: zodResolver(createShippingRuleSchema),
    defaultValues: {
      city: rule?.city ?? '',
      charge: rule?.charge,
      isActive: rule?.isActive ?? true,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (rule) {
        await updateRule.mutateAsync({ id: rule.id, input: values });
      } else {
        await createRule.mutateAsync(values);
      }
      onDone();
    } catch (error) {
      const { fieldErrors } = normalizeApiError(error);
      for (const [field, message] of Object.entries(fieldErrors)) {
        setError(field as keyof CreateShippingRuleInput, { message });
      }
      // The general message (e.g. a duplicate-city 409) is shown by the toast.
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormField
        label="City"
        htmlFor="rule-city"
        error={errors.city?.message}
        required
        hint="Matched case-insensitively against the customer's delivery city."
      >
        <Input
          id="rule-city"
          placeholder="e.g. Karachi"
          invalid={Boolean(errors.city)}
          {...register('city')}
        />
      </FormField>

      <FormField
        label="Charge (PKR)"
        htmlFor="rule-charge"
        error={errors.charge?.message}
        required
        hint="Flat delivery charge applied to orders shipped to this city."
      >
        <Input
          id="rule-charge"
          type="number"
          min={0}
          step={1}
          placeholder="e.g. 250"
          invalid={Boolean(errors.charge)}
          {...register('charge', {
            setValueAs: (v: string) => (v === '' || v == null ? undefined : Number(v)),
          })}
        />
      </FormField>

      <FormField label="Status">
        <label className="flex items-center gap-2 pt-1 text-sm text-charcoal">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-beige text-navy focus:ring-2 focus:ring-gold/60"
            {...register('isActive')}
          />
          Active (a paused rule falls back to the default charge)
        </label>
      </FormField>

      <div className="flex items-center justify-end gap-2 border-t border-beige pt-4">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {isEdit ? 'Save changes' : 'Add city rule'}
        </Button>
      </div>
    </form>
  );
}

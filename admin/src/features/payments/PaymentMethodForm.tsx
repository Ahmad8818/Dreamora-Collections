import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createPaymentMethodSchema, paymentRequiresVerification } from '@dreamora/shared';
import type {
  PaymentMethod,
  PaymentMethodType,
  CreatePaymentMethodInput,
} from '@dreamora/shared';
import {
  useCreatePaymentMethod,
  useUpdatePaymentMethod,
} from '@/hooks/usePaymentMethodsApi';
import { normalizeApiError } from '@/lib/apiError';
import { FormField } from '@/components/common/FormField';
import { Input } from '@/components/common/Input';
import { Textarea } from '@/components/common/Textarea';
import { Select } from '@/components/common/Select';
import { Button } from '@/components/common/Button';
import { ImageUploader } from '@/components/common/ImageUploader';

/**
 * Create/edit form for a payment method (CLAUDE.md §15). Validates with the
 * shared `createPaymentMethodSchema` in both modes so its "a manual method must
 * be payable" refine gives immediate feedback here too; the server re-checks
 * the merged document on update. `type` is chosen once on create and is fixed
 * afterward (it defines the verification semantics), so edit shows it read-only
 * and never sends it back. COD needs no account details; the manual methods
 * (Bank Transfer / Easypaisa / JazzCash) carry the info a customer pays to.
 */
export const PAYMENT_TYPE_LABELS: Record<PaymentMethodType, string> = {
  COD: 'Cash on Delivery',
  BANK_TRANSFER: 'Bank Transfer',
  EASYPAISA: 'Easypaisa',
  JAZZCASH: 'JazzCash',
};

interface PaymentMethodFormProps {
  method?: PaymentMethod;
  /** Types not yet configured — the create-mode picker only offers these. */
  availableTypes: PaymentMethodType[];
  onDone: () => void;
  onCancel: () => void;
}

export function PaymentMethodForm({
  method,
  availableTypes,
  onDone,
  onCancel,
}: PaymentMethodFormProps) {
  const isEdit = Boolean(method);
  const createMethod = useCreatePaymentMethod();
  const updateMethod = useUpdatePaymentMethod();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreatePaymentMethodInput>({
    resolver: zodResolver(createPaymentMethodSchema),
    defaultValues: {
      type: method?.type ?? availableTypes[0],
      label: method?.label ?? '',
      accountTitle: method?.accountTitle ?? '',
      accountNumber: method?.accountNumber ?? '',
      iban: method?.iban ?? '',
      qrImage: method?.qrImage ?? undefined,
      instructions: method?.instructions ?? '',
      isActive: method?.isActive ?? true,
      sortOrder: method?.sortOrder,
    },
  });

  const type = watch('type');
  const qrImage = watch('qrImage');
  const isManual = type ? paymentRequiresVerification(type) : false;

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (method) {
        await updateMethod.mutateAsync({ id: method.id, input: values });
      } else {
        await createMethod.mutateAsync(values);
      }
      onDone();
    } catch (error) {
      const { fieldErrors } = normalizeApiError(error);
      for (const [field, message] of Object.entries(fieldErrors)) {
        setError(field as keyof CreatePaymentMethodInput, { message });
      }
      // The general message (e.g. a duplicate-type 409) is shown by the toast.
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormField label="Method type" htmlFor="pm-type" error={errors.type?.message} required>
        {isEdit ? (
          <div className="rounded-md border border-beige bg-beige/30 px-3 py-2 text-sm text-charcoal">
            {method ? PAYMENT_TYPE_LABELS[method.type] : ''}
            <span className="ml-2 text-xs text-charcoal/50">(cannot be changed)</span>
          </div>
        ) : (
          <Select id="pm-type" invalid={Boolean(errors.type)} {...register('type')}>
            {availableTypes.map((t) => (
              <option key={t} value={t}>
                {PAYMENT_TYPE_LABELS[t]}
              </option>
            ))}
          </Select>
        )}
      </FormField>

      <FormField
        label="Label"
        htmlFor="pm-label"
        error={errors.label?.message}
        required
        hint="Shown to the customer at checkout, e.g. “Meezan Bank” or “JazzCash (0300…)”."
      >
        <Input id="pm-label" invalid={Boolean(errors.label)} {...register('label')} />
      </FormField>

      {isManual ? (
        <fieldset className="space-y-4 rounded-md border border-beige p-4">
          <legend className="px-1 text-xs font-medium uppercase tracking-wide text-charcoal/55">
            Payment details
          </legend>
          <p className="text-xs text-charcoal/55">
            Provide at least one of the following so the customer can pay: account number, IBAN, QR
            image, or written instructions.
          </p>

          <FormField label="Account title" htmlFor="pm-acct-title" error={errors.accountTitle?.message}>
            <Input
              id="pm-acct-title"
              placeholder="Name on the account"
              invalid={Boolean(errors.accountTitle)}
              {...register('accountTitle')}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Account number"
              htmlFor="pm-acct-number"
              error={errors.accountNumber?.message}
            >
              <Input
                id="pm-acct-number"
                invalid={Boolean(errors.accountNumber)}
                {...register('accountNumber')}
              />
            </FormField>
            <FormField label="IBAN" htmlFor="pm-iban" error={errors.iban?.message}>
              <Input id="pm-iban" invalid={Boolean(errors.iban)} {...register('iban')} />
            </FormField>
          </div>

          <FormField
            label="QR image"
            error={errors.qrImage?.message}
            hint="Optional. A scannable QR for Easypaisa/JazzCash."
          >
            <ImageUploader
              folder="payment"
              max={1}
              value={qrImage ? [qrImage] : []}
              onChange={(urls) => setValue('qrImage', urls[0], { shouldDirty: true })}
            />
          </FormField>

          <FormField
            label="Instructions"
            htmlFor="pm-instructions"
            error={errors.instructions?.message}
            hint="Optional. Any steps the customer should follow before uploading their receipt."
          >
            <Textarea
              id="pm-instructions"
              rows={3}
              invalid={Boolean(errors.instructions)}
              {...register('instructions')}
            />
          </FormField>
        </fieldset>
      ) : (
        <p className="rounded-md border border-beige bg-ivory px-3 py-2 text-sm text-charcoal/60">
          Cash on Delivery needs no account details — the customer pays the courier on arrival.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          label="Sort order"
          htmlFor="pm-sort"
          error={errors.sortOrder?.message}
          hint="Lower numbers show first at checkout."
        >
          <Input
            id="pm-sort"
            type="number"
            placeholder="Auto"
            invalid={Boolean(errors.sortOrder)}
            {...register('sortOrder', {
              setValueAs: (v: string) => (v === '' || v == null ? undefined : Number(v)),
            })}
          />
        </FormField>
        <FormField label="Visibility">
          <label className="flex items-center gap-2 pt-2 text-sm text-charcoal">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-beige text-navy focus:ring-2 focus:ring-gold/60"
              {...register('isActive')}
            />
            Active (offered at checkout)
          </label>
        </FormField>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-beige pt-4">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {isEdit ? 'Save changes' : 'Add payment method'}
        </Button>
      </div>
    </form>
  );
}

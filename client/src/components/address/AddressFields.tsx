import { FormField } from '../common/FormField';
import { Input } from '../common/Input';

/**
 * The shipping-address field set (full name, phone, house/flat, street, city,
 * province, postal code), rendered as CONTROLLED inputs. One definition reused
 * by the checkout new-address form and the saved-address add/edit modal
 * (CLAUDE.md §5) — the two callers own their submit/validation and just feed
 * `value`/`onChange`/`errors` here. Field names match `shippingAddressInputSchema`
 * exactly, so a caller can validate the value with the shared schema directly.
 */
export interface AddressValue {
  fullName: string;
  phone: string;
  houseNo: string;
  street: string;
  city: string;
  province: string;
  postalCode: string;
}

export const EMPTY_ADDRESS: AddressValue = {
  fullName: '',
  phone: '',
  houseNo: '',
  street: '',
  city: '',
  province: '',
  postalCode: '',
};

interface AddressFieldsProps {
  value: AddressValue;
  onChange: (next: AddressValue) => void;
  errors?: Partial<Record<keyof AddressValue, string>>;
  idPrefix?: string;
  disabled?: boolean;
}

export function AddressFields({
  value,
  onChange,
  errors = {},
  idPrefix = 'addr',
  disabled = false,
}: AddressFieldsProps) {
  const set = (key: keyof AddressValue) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...value, [key]: e.target.value });

  return (
    <div className="space-y-4">
      <FormField label="Full name" htmlFor={`${idPrefix}-fullName`} error={errors.fullName} required>
        <Input
          id={`${idPrefix}-fullName`}
          value={value.fullName}
          onChange={set('fullName')}
          invalid={Boolean(errors.fullName)}
          autoComplete="name"
          disabled={disabled}
          placeholder="e.g. Ayesha Khan"
        />
      </FormField>

      <FormField
        label="Phone number"
        htmlFor={`${idPrefix}-phone`}
        error={errors.phone}
        hint="Pakistani mobile — e.g. 0300 1234567"
        required
      >
        <Input
          id={`${idPrefix}-phone`}
          value={value.phone}
          onChange={set('phone')}
          invalid={Boolean(errors.phone)}
          autoComplete="tel"
          inputMode="tel"
          disabled={disabled}
          placeholder="03001234567"
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="House / flat no."
          htmlFor={`${idPrefix}-houseNo`}
          error={errors.houseNo}
          required
        >
          <Input
            id={`${idPrefix}-houseNo`}
            value={value.houseNo}
            onChange={set('houseNo')}
            invalid={Boolean(errors.houseNo)}
            disabled={disabled}
            placeholder="House 12-B"
          />
        </FormField>

        <FormField
          label="Street / area"
          htmlFor={`${idPrefix}-street`}
          error={errors.street}
          required
        >
          <Input
            id={`${idPrefix}-street`}
            value={value.street}
            onChange={set('street')}
            invalid={Boolean(errors.street)}
            disabled={disabled}
            placeholder="Gulberg III"
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="City" htmlFor={`${idPrefix}-city`} error={errors.city} required>
          <Input
            id={`${idPrefix}-city`}
            value={value.city}
            onChange={set('city')}
            invalid={Boolean(errors.city)}
            autoComplete="address-level2"
            disabled={disabled}
            placeholder="Lahore"
          />
        </FormField>

        <FormField
          label="Province"
          htmlFor={`${idPrefix}-province`}
          error={errors.province}
          required
        >
          <Input
            id={`${idPrefix}-province`}
            value={value.province}
            onChange={set('province')}
            invalid={Boolean(errors.province)}
            autoComplete="address-level1"
            disabled={disabled}
            placeholder="Punjab"
          />
        </FormField>

        <FormField
          label="Postal code"
          htmlFor={`${idPrefix}-postalCode`}
          error={errors.postalCode}
        >
          <Input
            id={`${idPrefix}-postalCode`}
            value={value.postalCode}
            onChange={set('postalCode')}
            invalid={Boolean(errors.postalCode)}
            autoComplete="postal-code"
            inputMode="numeric"
            disabled={disabled}
            placeholder="54000"
          />
        </FormField>
      </div>
    </div>
  );
}

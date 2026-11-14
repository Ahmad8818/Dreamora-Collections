import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  formatPKR,
  updateShippingSettingsSchema,
} from '@dreamora/shared';
import type {
  ShippingRule,
  ShippingSettings,
  UpdateShippingSettingsInput,
} from '@dreamora/shared';
import {
  useShippingRules,
  useShippingSettings,
  useUpdateShippingSettings,
  useDeleteShippingRule,
} from '@/hooks/useShippingApi';
import { PageHeader } from '@/components/common/PageHeader';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Table, Tbody, Td, Th, Thead, Tr } from '@/components/common/Table';
import { StatusPill } from '@/components/common/StatusPill';
import { EmptyState } from '@/components/common/EmptyState';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Spinner } from '@/components/common/Spinner';
import { FormField } from '@/components/common/FormField';
import { Input } from '@/components/common/Input';
import { ShippingRuleForm } from './ShippingRuleForm';

/**
 * Shipping configuration screen (CLAUDE.md §14). Two panels: the store-wide
 * default charge (a singleton), and the optional per-city overrides. The
 * server resolves an order's charge as "active city rule, else default" and is
 * the sole authority — this screen only configures the inputs to that rule.
 */
export function ShippingPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Shipping charges"
        description="Set one default delivery charge for the whole store, then add city-specific overrides where you charge a different amount."
      />
      <DefaultChargeCard />
      <CityRulesCard />
    </div>
  );
}

// ── Default charge (singleton) ────────────────────────────────────────

function DefaultChargeCard() {
  const { data, isLoading, isError } = useShippingSettings();

  return (
    <Card>
      <h2 className="font-display text-lg text-navy">Default charge</h2>
      <p className="mt-1 text-sm text-charcoal/60">
        Applied to every order unless the delivery city has its own active rule below.
      </p>
      <div className="mt-4">
        {isLoading ? (
          <div className="flex items-center gap-3 text-sm text-charcoal/60">
            <Spinner /> Loading…
          </div>
        ) : isError || !data ? (
          <p className="text-sm text-red-600">Could not load shipping settings. Please retry.</p>
        ) : (
          <DefaultChargeForm settings={data} />
        )}
      </div>
    </Card>
  );
}

function DefaultChargeForm({ settings }: { settings: ShippingSettings }) {
  const update = useUpdateShippingSettings();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UpdateShippingSettingsInput>({
    resolver: zodResolver(updateShippingSettingsSchema),
    defaultValues: { defaultCharge: settings.defaultCharge },
  });

  const onSubmit = handleSubmit(async (values) => {
    await update.mutateAsync(values);
    // Re-baseline the form to the just-saved value so the field is no longer
    // "dirty" and the Save button disables again until the next real edit.
    reset(values);
  });

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-4" noValidate>
      <FormField
        label="Default charge (PKR)"
        htmlFor="default-charge"
        error={errors.defaultCharge?.message}
        className="w-48"
      >
        <Input
          id="default-charge"
          type="number"
          min={0}
          step={1}
          invalid={Boolean(errors.defaultCharge)}
          {...register('defaultCharge', {
            setValueAs: (v: string) => (v === '' || v == null ? undefined : Number(v)),
          })}
        />
      </FormField>
      <div className="pb-1">
        <Button type="submit" isLoading={isSubmitting} disabled={!isDirty}>
          Save default
        </Button>
      </div>
      <p className="pb-2 text-sm text-charcoal/55">
        Currently <strong className="text-navy">{formatPKR(settings.defaultCharge)}</strong>.
      </p>
    </form>
  );
}

// ── Per-city rules ────────────────────────────────────────────────────

function CityRulesCard() {
  const { data, isLoading, isError } = useShippingRules();
  const deleteRule = useDeleteShippingRule();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ShippingRule | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ShippingRule | null>(null);

  const rules = useMemo(
    () => [...(data ?? [])].sort((a, b) => a.city.localeCompare(b.city)),
    [data],
  );

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (rule: ShippingRule) => {
    setEditing(rule);
    setFormOpen(true);
  };
  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteRule.mutateAsync(deleteTarget.id);
    } catch {
      // Error already surfaced by the hook's toast.
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <Card className="p-0">
      <div className="flex items-center justify-between border-b border-beige px-5 py-4">
        <div>
          <h2 className="font-display text-lg text-navy">City-specific charges</h2>
          <p className="mt-0.5 text-sm text-charcoal/60">
            Overrides the default for a specific city. A paused rule falls back to the default.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New city rule
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-3 py-16 text-sm text-charcoal/60">
          <Spinner /> Loading rules…
        </div>
      ) : isError ? (
        <div className="py-16 text-center text-sm text-red-600">
          Could not load shipping rules. Please check the server connection and retry.
        </div>
      ) : rules.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-6 w-6" aria-hidden="true" />}
          title="No city rules yet"
          description="Every order uses the default charge. Add a rule to charge a different amount for a specific city."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New city rule
            </Button>
          }
        />
      ) : (
        <Table>
          <Thead>
            <Tr>
              <Th>City</Th>
              <Th>Charge</Th>
              <Th>Status</Th>
              <Th className="text-right">Actions</Th>
            </Tr>
          </Thead>
          <Tbody>
            {rules.map((rule) => (
              <Tr key={rule.id}>
                <Td>
                  <span className="font-medium capitalize text-navy">{rule.city}</span>
                </Td>
                <Td>{formatPKR(rule.charge)}</Td>
                <Td>
                  <StatusPill tone={rule.isActive ? 'success' : 'neutral'}>
                    {rule.isActive ? 'Active' : 'Paused'}
                  </StatusPill>
                </Td>
                <Td>
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEdit(rule)}
                      aria-label={`Edit ${rule.city} rule`}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(rule)}
                      aria-label={`Delete ${rule.city} rule`}
                      className="text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? 'Edit city rule' : 'New city rule'}
        size="md"
      >
        {formOpen ? (
          <ShippingRuleForm rule={editing ?? undefined} onDone={closeForm} onCancel={closeForm} />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete city rule"
        message={
          <>
            Delete the shipping rule for <strong className="capitalize">{deleteTarget?.city}</strong>?
            Orders to this city will then use the default charge.
          </>
        }
        confirmLabel="Delete"
        danger
        loading={deleteRule.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </Card>
  );
}

import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, CreditCard, Pencil, Plus, Trash2 } from 'lucide-react';
import { PAYMENT_METHOD_TYPE } from '@dreamora/shared';
import type { PaymentMethod, PaymentMethodType } from '@dreamora/shared';
import {
  usePaymentMethods,
  useDeletePaymentMethod,
  useReorderPaymentMethods,
} from '@/hooks/usePaymentMethodsApi';
import { PageHeader } from '@/components/common/PageHeader';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Table, Tbody, Td, Th, Thead, Tr } from '@/components/common/Table';
import { StatusPill } from '@/components/common/StatusPill';
import { EmptyState } from '@/components/common/EmptyState';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Spinner } from '@/components/common/Spinner';
import { PaymentMethodForm, PAYMENT_TYPE_LABELS } from './PaymentMethodForm';

/**
 * Payment methods list + create/edit/delete/reorder (CLAUDE.md §15). Exactly
 * one method may exist per type (enforced server-side, surfaced as a 409), so
 * the "New method" action is disabled once all four types are configured, and
 * the create form only offers the types not yet used. Order controls how the
 * methods appear at checkout and is set with up/down buttons, matching the
 * categories pattern (no drag-and-drop dependency).
 */
const ALL_TYPES = Object.values(PAYMENT_METHOD_TYPE) as PaymentMethodType[];

/** Short, human-readable summary of what a customer would pay to. */
function detailSummary(method: PaymentMethod): string {
  if (method.type === PAYMENT_METHOD_TYPE.COD) return 'No details needed';
  const parts: string[] = [];
  if (method.accountNumber) parts.push(method.accountNumber);
  if (method.iban) parts.push(method.iban);
  if (method.qrImage) parts.push('QR image');
  if (method.instructions && parts.length === 0) parts.push('Instructions');
  return parts.length > 0 ? parts.join(' · ') : '—';
}

export function PaymentMethodsPage() {
  const { data, isLoading, isError } = usePaymentMethods();
  const reorder = useReorderPaymentMethods();
  const deleteMethod = useDeletePaymentMethod();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PaymentMethod | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PaymentMethod | null>(null);

  const methods = useMemo(
    () =>
      [...(data ?? [])].sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label)),
    [data],
  );

  const availableTypes = useMemo(() => {
    const configured = new Set(methods.map((m) => m.type));
    return ALL_TYPES.filter((t) => !configured.has(t));
  }, [methods]);

  const allConfigured = availableTypes.length === 0;

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (method: PaymentMethod) => {
    setEditing(method);
    setFormOpen(true);
  };
  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= methods.length) return;
    const next = [...methods];
    const current = next[index];
    const swap = next[target];
    if (!current || !swap) return;
    next[index] = swap;
    next[target] = current;
    reorder.mutate({ items: next.map((method, position) => ({ id: method.id, sortOrder: position })) });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMethod.mutateAsync(deleteTarget.id);
    } catch {
      // Any error is already surfaced as a toast by the hook.
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payment methods"
        description="Configure how customers pay. Cash on Delivery needs no verification; Bank Transfer, Easypaisa, and JazzCash require the customer to submit a receipt an admin later verifies."
        actions={
          <Button onClick={openCreate} disabled={allConfigured}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New method
          </Button>
        }
      />

      {allConfigured ? (
        <p className="text-sm text-charcoal/55">
          All four payment methods are configured. Edit an existing one to make changes.
        </p>
      ) : null}

      <Card className="p-0">
        {isLoading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-sm text-charcoal/60">
            <Spinner /> Loading payment methods…
          </div>
        ) : isError ? (
          <div className="py-16 text-center text-sm text-red-600">
            Could not load payment methods. Please check the server connection and retry.
          </div>
        ) : methods.length === 0 ? (
          <EmptyState
            icon={<CreditCard className="h-6 w-6" aria-hidden="true" />}
            title="No payment methods yet"
            description="Add at least one method (start with Cash on Delivery) so customers can check out."
            action={
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                New method
              </Button>
            }
          />
        ) : (
          <Table>
            <Thead>
              <Tr>
                <Th className="w-20">Order</Th>
                <Th>Method</Th>
                <Th>Details</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </Tr>
            </Thead>
            <Tbody>
              {methods.map((method, index) => (
                <Tr key={method.id}>
                  <Td>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => move(index, -1)}
                        disabled={index === 0 || reorder.isPending}
                        aria-label={`Move ${method.label} up`}
                        className="rounded p-1 text-charcoal/50 transition-colors hover:bg-beige/60 hover:text-navy disabled:pointer-events-none disabled:opacity-30"
                      >
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(index, 1)}
                        disabled={index === methods.length - 1 || reorder.isPending}
                        aria-label={`Move ${method.label} down`}
                        className="rounded p-1 text-charcoal/50 transition-colors hover:bg-beige/60 hover:text-navy disabled:pointer-events-none disabled:opacity-30"
                      >
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </Td>
                  <Td>
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-beige/60 text-navy">
                        <CreditCard className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-navy">{method.label}</div>
                        <div className="text-xs text-charcoal/55">
                          {PAYMENT_TYPE_LABELS[method.type]}
                        </div>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <span className="text-sm text-charcoal/70">{detailSummary(method)}</span>
                  </Td>
                  <Td>
                    <StatusPill tone={method.isActive ? 'success' : 'neutral'}>
                      {method.isActive ? 'Active' : 'Hidden'}
                    </StatusPill>
                  </Td>
                  <Td>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(method)}
                        aria-label={`Edit ${method.label}`}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(method)}
                        aria-label={`Delete ${method.label}`}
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
      </Card>

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? 'Edit payment method' : 'New payment method'}
        size="lg"
      >
        {formOpen ? (
          <PaymentMethodForm
            method={editing ?? undefined}
            availableTypes={availableTypes}
            onDone={closeForm}
            onCancel={closeForm}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete payment method"
        message={
          <>
            Delete <strong>{deleteTarget?.label}</strong>? Customers will no longer be able to choose
            it at checkout. This does not affect past orders.
          </>
        }
        confirmLabel="Delete"
        danger
        loading={deleteMethod.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

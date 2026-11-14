import { useState } from 'react';
import { Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { formatPKR } from '@dreamora/shared';
import type { ProductVariant, VariantGroup } from '@dreamora/shared';
import { useDeleteVariant, useProductVariants } from '@/hooks/useVariantsApi';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Table, Tbody, Td, Th, Thead, Tr } from '@/components/common/Table';
import { StatusPill } from '@/components/common/StatusPill';
import { EmptyState } from '@/components/common/EmptyState';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Spinner } from '@/components/common/Spinner';
import { VariantForm } from './VariantForm';

/**
 * Manages the sellable variants of a saved product. The backend refuses to
 * create a variant until the product declares at least one variant group, so
 * this panel gates the "Add variant" action on `variantGroups` and explains why
 * when there are none. `startingPrice` on the product refreshes automatically:
 * every mutation here invalidates the product detail (see useVariantsApi).
 */
interface VariantsPanelProps {
  productId: string;
  variantGroups: VariantGroup[];
}

function stockCell(variant: ProductVariant) {
  if (variant.stock <= 0) {
    return <StatusPill tone="danger">Out of stock</StatusPill>;
  }
  if (variant.stock <= variant.lowStockThreshold) {
    return (
      <span className="inline-flex items-center gap-2">
        <span className="text-charcoal">{variant.stock}</span>
        <StatusPill tone="warning">Low</StatusPill>
      </span>
    );
  }
  return <span className="text-charcoal">{variant.stock}</span>;
}

export function VariantsPanel({ productId, variantGroups }: VariantsPanelProps) {
  const { data: variants, isLoading, isError } = useProductVariants(productId);
  const deleteVariant = useDeleteVariant();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProductVariant | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductVariant | null>(null);

  const hasGroups = variantGroups.length > 0;

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (variant: ProductVariant) => {
    setEditing(variant);
    setFormOpen(true);
  };
  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteVariant.mutateAsync({ id: deleteTarget.id, productId });
    } catch {
      // Surfaced as a toast by the hook.
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <Card className="p-0">
      <div className="flex items-center justify-between gap-3 border-b border-beige p-4">
        <div>
          <h2 className="font-display text-lg text-navy">Variants</h2>
          <p className="text-sm text-charcoal/55">
            The sellable units of this product. Price and stock are tracked per variant.
          </p>
        </div>
        {hasGroups ? (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add variant
          </Button>
        ) : null}
      </div>

      {!hasGroups ? (
        <EmptyState
          icon={<Layers className="h-6 w-6" aria-hidden="true" />}
          title="Add a variant group first"
          description="Define at least one variant group (e.g. Size) above and save the product before adding variants."
        />
      ) : isLoading ? (
        <div className="flex items-center justify-center gap-3 py-12 text-sm text-charcoal/60">
          <Spinner /> Loading variants…
        </div>
      ) : isError ? (
        <div className="py-12 text-center text-sm text-red-600">Could not load variants.</div>
      ) : !variants || variants.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-6 w-6" aria-hidden="true" />}
          title="No variants yet"
          description="Add the first sellable variant to set its price and stock."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add variant
            </Button>
          }
        />
      ) : (
        <Table>
          <Thead>
            <Tr>
              <Th>Options</Th>
              <Th>SKU</Th>
              <Th>Price</Th>
              <Th>Stock</Th>
              <Th>Status</Th>
              <Th className="text-right">Actions</Th>
            </Tr>
          </Thead>
          <Tbody>
            {variants.map((variant) => (
              <Tr key={variant.id}>
                <Td>
                  <span className="font-medium text-navy">
                    {variant.attributes.map((attr) => `${attr.group}: ${attr.value}`).join('  ·  ') ||
                      '—'}
                  </span>
                </Td>
                <Td>
                  <code className="rounded bg-ivory px-1.5 py-0.5 text-xs text-charcoal/70">
                    {variant.sku}
                  </code>
                </Td>
                <Td>
                  <span className="text-charcoal">{formatPKR(variant.price)}</span>
                  {variant.compareAtPrice != null ? (
                    <span className="ml-2 text-xs text-charcoal/40 line-through">
                      {formatPKR(variant.compareAtPrice)}
                    </span>
                  ) : null}
                </Td>
                <Td>{stockCell(variant)}</Td>
                <Td>
                  <StatusPill tone={variant.isActive ? 'success' : 'neutral'}>
                    {variant.isActive ? 'Active' : 'Hidden'}
                  </StatusPill>
                </Td>
                <Td>
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEdit(variant)}
                      aria-label={`Edit variant ${variant.sku}`}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(variant)}
                      aria-label={`Delete variant ${variant.sku}`}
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
        title={editing ? 'Edit variant' : 'Add variant'}
        size="lg"
      >
        {formOpen ? (
          <VariantForm
            productId={productId}
            variantGroups={variantGroups}
            variant={editing ?? undefined}
            onDone={closeForm}
            onCancel={closeForm}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete variant"
        message={
          <>
            Delete variant <strong>{deleteTarget?.sku}</strong>? This cannot be undone.
          </>
        }
        confirmLabel="Delete"
        danger
        loading={deleteVariant.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </Card>
  );
}

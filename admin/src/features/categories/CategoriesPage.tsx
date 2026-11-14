import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, FolderTree, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Category } from '@dreamora/shared';
import { useCategories, useDeleteCategory, useReorderCategories } from '@/hooks/useCategoriesApi';
import { PageHeader } from '@/components/common/PageHeader';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Table, Tbody, Td, Th, Thead, Tr } from '@/components/common/Table';
import { StatusPill } from '@/components/common/StatusPill';
import { EmptyState } from '@/components/common/EmptyState';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Spinner } from '@/components/common/Spinner';
import { CategoryForm } from './CategoryForm';

/**
 * Categories list + create/edit/delete/reorder. Ordering uses simple up/down
 * buttons (not a drag-and-drop library) that recompute the whole ordered set
 * and PATCH it to `/admin/categories/reorder`, matching the shared
 * `reorderCategoriesSchema` ({ items: [{ id, sortOrder }] }). The delete flow
 * relies on the hook's toast to surface the backend 409 raised when a category
 * still has products assigned.
 */
export function CategoriesPage() {
  const { data, isLoading, isError } = useCategories();
  const reorder = useReorderCategories();
  const deleteCategory = useDeleteCategory();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const categories = useMemo(
    () =>
      [...(data ?? [])].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
    [data],
  );

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (category: Category) => {
    setEditing(category);
    setFormOpen(true);
  };
  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;
    const next = [...categories];
    const current = next[index];
    const swap = next[target];
    if (!current || !swap) return;
    next[index] = swap;
    next[target] = current;
    reorder.mutate({ items: next.map((category, position) => ({ id: category.id, sortOrder: position })) });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCategory.mutateAsync(deleteTarget.id);
    } catch {
      // A 409 (products still assigned) or other error is already shown as a
      // toast by the hook; we just close the dialog.
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        description="Group the catalogue into browsable collections. Order controls how they appear in the store."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New category
          </Button>
        }
      />

      <Card className="p-0">
        {isLoading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-sm text-charcoal/60">
            <Spinner /> Loading categories…
          </div>
        ) : isError ? (
          <div className="py-16 text-center text-sm text-red-600">
            Could not load categories. Please check the server connection and retry.
          </div>
        ) : categories.length === 0 ? (
          <EmptyState
            icon={<FolderTree className="h-6 w-6" aria-hidden="true" />}
            title="No categories yet"
            description="Create your first category to start grouping products."
            action={
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                New category
              </Button>
            }
          />
        ) : (
          <Table>
            <Thead>
              <Tr>
                <Th className="w-20">Order</Th>
                <Th>Category</Th>
                <Th>Slug</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </Tr>
            </Thead>
            <Tbody>
              {categories.map((category, index) => (
                <Tr key={category.id}>
                  <Td>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => move(index, -1)}
                        disabled={index === 0 || reorder.isPending}
                        aria-label={`Move ${category.name} up`}
                        className="rounded p-1 text-charcoal/50 transition-colors hover:bg-beige/60 hover:text-navy disabled:pointer-events-none disabled:opacity-30"
                      >
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(index, 1)}
                        disabled={index === categories.length - 1 || reorder.isPending}
                        aria-label={`Move ${category.name} down`}
                        className="rounded p-1 text-charcoal/50 transition-colors hover:bg-beige/60 hover:text-navy disabled:pointer-events-none disabled:opacity-30"
                      >
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </Td>
                  <Td>
                    <div className="flex items-center gap-3">
                      {category.image ? (
                        <img
                          src={category.image}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-beige/60 text-charcoal/40">
                          <FolderTree className="h-4 w-4" aria-hidden="true" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-medium text-navy">{category.name}</div>
                        {category.description ? (
                          <div className="truncate text-xs text-charcoal/55">
                            {category.description}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <code className="rounded bg-ivory px-1.5 py-0.5 text-xs text-charcoal/70">
                      {category.slug}
                    </code>
                  </Td>
                  <Td>
                    <StatusPill tone={category.isActive ? 'success' : 'neutral'}>
                      {category.isActive ? 'Active' : 'Hidden'}
                    </StatusPill>
                  </Td>
                  <Td>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(category)}
                        aria-label={`Edit ${category.name}`}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(category)}
                        aria-label={`Delete ${category.name}`}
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
        title={editing ? 'Edit category' : 'New category'}
        size="lg"
      >
        {formOpen ? (
          <CategoryForm category={editing ?? undefined} onDone={closeForm} onCancel={closeForm} />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete category"
        message={
          <>
            Delete <strong>{deleteTarget?.name}</strong>? This cannot be undone. A category that
            still has products assigned cannot be deleted.
          </>
        }
        confirmLabel="Delete"
        danger
        loading={deleteCategory.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

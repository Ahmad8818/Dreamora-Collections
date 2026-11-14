import { Plus, Trash2 } from 'lucide-react';
import type { VariantGroup } from '@dreamora/shared';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { TagInput } from '@/components/common/TagInput';

/**
 * Editor for a product's admin-defined variant groups (CLAUDE.md §12 — groups
 * are never hardcoded to Size/Color). Each group has a free-text name and a
 * value list (TagInput, which already dedupes case-insensitively like the
 * shared schema). The authoritative uniqueness/limit rules live in
 * `variantGroupsSchema`; this component only provides the editing UX and defers
 * to the resolver/server for validation. Groups have no stable id before save,
 * so the array index is used as the React key.
 */
interface VariantGroupsEditorProps {
  value: VariantGroup[];
  onChange: (value: VariantGroup[]) => void;
  disabled?: boolean;
}

const MAX_GROUPS = 6;

export function VariantGroupsEditor({ value, onChange, disabled }: VariantGroupsEditorProps) {
  const updateGroup = (index: number, patch: Partial<VariantGroup>) => {
    onChange(value.map((group, i) => (i === index ? { ...group, ...patch } : group)));
  };
  const addGroup = () => {
    if (value.length >= MAX_GROUPS) return;
    onChange([...value, { name: '', values: [] }]);
  };
  const removeGroup = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      {value.length === 0 ? (
        <p className="text-sm text-charcoal/55">
          No variant groups yet. Add a group like &ldquo;Size&rdquo; or &ldquo;Color&rdquo; to define
          how this product varies. A product sold as a single option needs none.
        </p>
      ) : null}

      {value.map((group, index) => (
        <div key={index} className="rounded-md border border-beige p-3">
          <div className="flex items-start gap-3">
            <div className="w-44 shrink-0">
              <label className="mb-1 block text-xs font-medium text-charcoal/70">Group name</label>
              <Input
                value={group.name}
                disabled={disabled}
                placeholder="e.g. Size"
                onChange={(event) => updateGroup(index, { name: event.target.value })}
              />
            </div>
            <div className="flex-1">
              <label className="mb-1 block text-xs font-medium text-charcoal/70">Values</label>
              <TagInput
                value={group.values}
                disabled={disabled}
                maxTags={50}
                placeholder="Type a value, press Enter"
                onChange={(values) => updateGroup(index, { values })}
              />
            </div>
            <button
              type="button"
              onClick={() => removeGroup(index)}
              disabled={disabled}
              aria-label={`Remove group ${group.name || index + 1}`}
              className="mt-6 rounded p-1.5 text-charcoal/50 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ))}

      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={addGroup}
          disabled={disabled || value.length >= MAX_GROUPS}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add variant group
        </Button>
        {value.length >= MAX_GROUPS ? (
          <span className="text-xs text-charcoal/50">Maximum of {MAX_GROUPS} groups.</span>
        ) : null}
      </div>
    </div>
  );
}

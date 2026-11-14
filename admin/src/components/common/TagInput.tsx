import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { clsx } from 'clsx';

/**
 * Controlled editor for a list of short string values — used for product
 * `tags`, `whatsIncluded`, and each variant group's `values`. Type a value and
 * press Enter or comma to add it; Backspace on an empty input removes the last
 * chip. Duplicate (case-insensitive) and blank entries are ignored so the
 * component upholds the same uniqueness rule the shared schema enforces.
 */
interface TagInputProps {
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  maxTags?: number;
  invalid?: boolean;
}

export function TagInput({
  value,
  onChange,
  placeholder,
  disabled,
  maxTags,
  invalid,
}: TagInputProps) {
  const [draft, setDraft] = useState('');

  const addTag = () => {
    const next = draft.trim();
    if (!next) return;
    if (maxTags != null && value.length >= maxTags) return;
    const exists = value.some((tag) => tag.toLowerCase() === next.toLowerCase());
    if (!exists) onChange([...value, next]);
    setDraft('');
  };

  const removeTag = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTag();
    } else if (event.key === 'Backspace' && draft === '' && value.length > 0) {
      removeTag(value.length - 1);
    }
  };

  return (
    <div
      className={clsx(
        'flex min-h-[42px] w-full flex-wrap items-center gap-1.5 rounded-md border bg-white px-2 py-1.5 shadow-sm',
        'focus-within:ring-2 focus-within:ring-gold/60',
        invalid ? 'border-red-400' : 'border-beige',
        disabled && 'cursor-not-allowed bg-beige/40',
      )}
    >
      {value.map((tag, index) => (
        <span
          key={`${tag}-${index}`}
          className="inline-flex items-center gap-1 rounded bg-beige px-2 py-0.5 text-xs text-charcoal"
        >
          {tag}
          {!disabled ? (
            <button
              type="button"
              onClick={() => removeTag(index)}
              aria-label={`Remove ${tag}`}
              className="text-charcoal/50 hover:text-charcoal"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ) : null}
        </span>
      ))}
      <input
        value={draft}
        disabled={disabled}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={addTag}
        placeholder={value.length === 0 ? placeholder : undefined}
        className="min-w-[8ch] flex-1 bg-transparent px-1 py-0.5 text-sm outline-none placeholder:text-charcoal/40"
      />
    </div>
  );
}

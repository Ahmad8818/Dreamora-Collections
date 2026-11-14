import { useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { useUploadImage } from '../../hooks/useUploadImage';
import type { UploadFolder } from '../../hooks/useUploadImage';
import { useToast } from './Toast';
import { normalizeApiError } from '../../lib/apiError';

/**
 * Controlled multi-image uploader used by every catalog form (products,
 * categories, variants). Operates on a plain `string[]` of Cloudinary URLs —
 * the exact shape the shared schemas expect for `images` — so it drops
 * straight onto an RHF field. The server endpoint is single-file, so multiple
 * selected files are uploaded sequentially; any that succeed before an error
 * are still kept. Removal only drops the URL from the list (best-effort
 * Cloudinary cleanup is a server-side concern).
 */
interface ImageUploaderProps {
  value: string[];
  onChange: (urls: string[]) => void;
  folder: UploadFolder;
  max?: number;
  disabled?: boolean;
}

export function ImageUploader({
  value,
  onChange,
  folder,
  max = 12,
  disabled = false,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { mutateAsync } = useUploadImage();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const remaining = max - value.length;
  const canAdd = !disabled && !busy && remaining > 0;

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).slice(0, remaining);
    setBusy(true);
    const uploaded: string[] = [];
    try {
      for (const file of files) {
        const result = await mutateAsync({ file, folder });
        uploaded.push(result.url);
      }
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      // Persist whatever succeeded, even if a later file failed.
      if (uploaded.length > 0) onChange([...value, ...uploaded]);
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const removeAt = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-3">
        {value.map((url, index) => (
          <div
            key={url}
            className="group relative h-24 w-24 overflow-hidden rounded-md border border-beige bg-ivory"
          >
            <img src={url} alt={`Upload ${index + 1}`} className="h-full w-full object-cover" />
            {!disabled ? (
              <button
                type="button"
                onClick={() => removeAt(index)}
                aria-label={`Remove image ${index + 1}`}
                className="absolute right-1 top-1 rounded-full bg-navy/70 p-1 text-white opacity-0 transition-opacity hover:bg-navy group-hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ))}
        {canAdd ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-md border border-dashed border-beige text-charcoal/50 transition-colors hover:border-gold hover:text-gold"
          >
            {busy ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            )}
            <span className="text-xs">{busy ? 'Uploading' : 'Add'}</span>
          </button>
        ) : null}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple={remaining > 1}
        className="hidden"
        onChange={(event) => void handleFiles(event.target.files)}
      />
      <p className="text-xs text-charcoal/50">
        {value.length}/{max} images &middot; JPG, PNG, or WEBP
      </p>
    </div>
  );
}

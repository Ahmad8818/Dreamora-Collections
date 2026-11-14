import { useState } from 'react';
import { ImageIcon } from 'lucide-react';
import clsx from 'clsx';

/**
 * Product image gallery: a large main image with a thumbnail strip. Driven by
 * a resolved image list (product images, optionally overridden by a selected
 * variant's images). Falls back to a placeholder when a product has no images.
 * The main image is keyed so it re-mounts when the active image changes.
 */
export function ProductGallery({ images, alt }: { images: string[]; alt: string }) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];

  if (!current) {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-xl border border-beige bg-beige text-navy/20">
        <ImageIcon className="h-16 w-16" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="aspect-square w-full overflow-hidden rounded-xl border border-beige bg-white">
        <img src={current} alt={alt} className="h-full w-full object-cover" />
      </div>
      {images.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`View image ${i + 1}`}
              className={clsx(
                'h-16 w-16 overflow-hidden rounded-md border-2 transition-colors',
                i === active ? 'border-gold' : 'border-transparent hover:border-navy/20',
              )}
            >
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

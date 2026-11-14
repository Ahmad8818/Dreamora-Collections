import { ChevronLeft, ChevronRight } from 'lucide-react';
import clsx from 'clsx';

/**
 * Pagination control over a `PaginatedResult` (page / totalPages). Renders a
 * compact window of page numbers with prev/next; hides itself when there is
 * only one page. Purely presentational — the parent owns the current page
 * (typically synced to a URL search param).
 */
export function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  // Window of up to 5 page numbers centered on the current page.
  const windowSize = 5;
  let start = Math.max(1, page - Math.floor(windowSize / 2));
  const end = Math.min(totalPages, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);
  const pages: number[] = [];
  for (let p = start; p <= end; p += 1) pages.push(p);

  const baseBtn =
    'inline-flex h-10 min-w-10 items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <nav className="flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
        className={clsx(baseBtn, 'border-navy/20 bg-white text-navy hover:bg-navy/5')}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {start > 1 && <span className="px-1 text-charcoal/40">…</span>}

      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPageChange(p)}
          aria-current={p === page ? 'page' : undefined}
          className={clsx(
            baseBtn,
            p === page
              ? 'border-navy bg-navy text-white'
              : 'border-navy/20 bg-white text-navy hover:bg-navy/5',
          )}
        >
          {p}
        </button>
      ))}

      {end < totalPages && <span className="px-1 text-charcoal/40">…</span>}

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Next page"
        className={clsx(baseBtn, 'border-navy/20 bg-white text-navy hover:bg-navy/5')}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}

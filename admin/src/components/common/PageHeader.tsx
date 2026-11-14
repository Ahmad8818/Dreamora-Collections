import type { ReactNode } from 'react';

/**
 * Consistent page title block used at the top of every admin screen — the
 * editorial serif heading, an optional supporting line, and a right-aligned
 * slot for primary actions (e.g. "New product").
 */
interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl text-navy">{title}</h1>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm text-charcoal/60">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}

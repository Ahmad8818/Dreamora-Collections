import type { ReactNode } from 'react';

/**
 * Neutral empty-state block for tables/lists with no rows yet. Optional icon
 * (a lucide element) and an action slot for the primary "create" affordance.
 */
interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      {icon ? <div className="text-navy/30">{icon}</div> : null}
      <div>
        <p className="font-display text-lg text-navy">{title}</p>
        {description ? (
          <p className="mt-1 text-sm text-charcoal/60">{description}</p>
        ) : null}
      </div>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

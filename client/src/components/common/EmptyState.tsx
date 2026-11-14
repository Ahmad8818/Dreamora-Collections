import type { ComponentType, ReactNode } from 'react';
import { PackageOpen } from 'lucide-react';

/**
 * Neutral "nothing here" panel — used for empty product grids, an empty cart,
 * or a category with no products yet. Optional icon + action slot.
 */
export function EmptyState({
  title,
  description,
  icon: Icon = PackageOpen,
  action,
}: {
  title: string;
  description?: string;
  icon?: ComponentType<{ className?: string }>;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-navy/15 bg-white/60 px-6 py-16 text-center">
      <Icon className="h-10 w-10 text-navy/30" />
      <h3 className="font-display text-xl text-navy">{title}</h3>
      {description && <p className="max-w-md text-sm text-charcoal/60">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

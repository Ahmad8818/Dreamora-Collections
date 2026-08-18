import type { ReactNode } from 'react';

/**
 * Base layout shell for every authenticated admin page (sidebar + content
 * area). The real sidebar navigation (Dashboard, Products, Orders, ...)
 * is built out in Phase 5 alongside the modules it links to — this is the
 * structural placeholder so routing has somewhere to render into.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <aside className="w-60 shrink-0 bg-navy text-white p-6">
        <div className="font-display text-xl tracking-wide text-gold">Dreamora</div>
        <div className="text-xs text-white/60 -mt-1">Admin</div>
      </aside>
      <main className="flex-1 bg-ivory p-8">{children}</main>
    </div>
  );
}

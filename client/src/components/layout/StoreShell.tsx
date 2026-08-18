import type { ReactNode } from 'react';

/**
 * Base layout shell for every storefront page (navbar + content + footer
 * placeholder). Full Navbar, floating cart, and WhatsApp button are built
 * in Phase 8 alongside the shopping pages — this is the structural
 * placeholder so routing has somewhere to render into.
 */
export function StoreShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-beige px-6 py-4">
        <span className="font-display text-xl text-navy tracking-wide">
          Dreamora <span className="text-gold">Collections</span>
        </span>
      </header>
      <main className="flex-1 bg-ivory p-8">{children}</main>
      <footer className="border-t border-beige px-6 py-4 text-xs text-charcoal/60">
        © {new Date().getFullYear()} Dreamora Collections. Pakistan.
      </footer>
    </div>
  );
}

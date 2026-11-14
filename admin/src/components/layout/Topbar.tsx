import { Menu } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';

/**
 * Slim top bar for the content area. On mobile it exposes the hamburger that
 * opens the sidebar drawer; on all sizes it shows who is signed in. Logout
 * lives in the sidebar footer (SidebarContent).
 */
export function Topbar({ onOpenSidebar }: { onOpenSidebar: () => void }) {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-beige bg-white/90 px-4 backdrop-blur md:px-8">
      <button
        type="button"
        onClick={onOpenSidebar}
        aria-label="Open menu"
        className="rounded-md p-2 text-charcoal/70 transition-colors hover:bg-beige/60 md:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      <div className="flex-1" />

      {user ? (
        <div className="text-right">
          <p className="text-sm font-medium text-charcoal">{user.fullName}</p>
          <p className="text-xs text-charcoal/50">{user.email}</p>
        </div>
      ) : null}
    </header>
  );
}

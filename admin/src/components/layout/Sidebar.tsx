import { NavLink } from 'react-router-dom';
import {
  CreditCard,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Package,
  Percent,
  ReceiptText,
  Settings,
  ShoppingCart,
  Star,
  Truck,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '@/features/auth/AuthContext';

/**
 * The admin navigation. Live modules (Dashboard, Categories, Products,
 * Shipping, Payment Methods) link to real screens; every other documented
 * module (CLAUDE.md §10) is shown but disabled with a "soon" treatment so the
 * full scope of the panel is visible without linking to routes that do not
 * exist yet.
 */
interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const ACTIVE_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/categories', label: 'Categories', icon: FolderTree },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/shipping', label: 'Shipping', icon: Truck },
  { to: '/payment-methods', label: 'Payment Methods', icon: CreditCard },
];

const SOON_ITEMS: { label: string; icon: LucideIcon }[] = [
  { label: 'Orders', icon: ShoppingCart },
  { label: 'Payment Verification', icon: ReceiptText },
  { label: 'Deals', icon: Percent },
  { label: 'Hero', icon: ImageIcon },
  { label: 'Top Bar', icon: Megaphone },
  { label: 'Customers', icon: Users },
  { label: 'Reviews', icon: Star },
  { label: 'Settings', icon: Settings },
];

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { logout } = useAuth();

  return (
    <div className="flex h-full flex-col bg-navy text-white">
      <div className="px-6 py-5">
        <p className="font-display text-xl leading-tight">
          Dreamora <span className="text-gold">Collections</span>
        </p>
        <p className="mt-0.5 text-xs uppercase tracking-widest text-white/40">Admin</p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {ACTIVE_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'bg-gold font-medium text-navy'
                  : 'text-white/80 hover:bg-white/10 hover:text-white',
              )
            }
          >
            <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            {item.label}
          </NavLink>
        ))}

        <p className="px-3 pb-1 pt-6 text-[11px] font-semibold uppercase tracking-wider text-white/40">
          Coming soon
        </p>
        {SOON_ITEMS.map((item) => (
          <div
            key={item.label}
            aria-disabled="true"
            title="Available in a later phase"
            className="flex cursor-not-allowed items-center gap-3 rounded-md px-3 py-2 text-sm text-white/35"
          >
            <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            {item.label}
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            void logout();
          }}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
          Log out
        </button>
      </div>
    </div>
  );
}

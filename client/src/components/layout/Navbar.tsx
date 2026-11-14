import { useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, Search, ShoppingCart } from 'lucide-react';
import clsx from 'clsx';

import { useCart } from '../../features/cart/CartContext';
import { useCategories } from '../../hooks/useCategories';
import { Logo } from '../common/Logo';
import { Container } from '../common/Container';
import { Input } from '../common/Input';
import { Drawer } from '../common/Drawer';

/**
 * Sticky storefront header: brand wordmark, category navigation (real
 * categories from `GET /categories`), a search box that submits to
 * `/shop?search=`, and a cart button with a live item-count badge that opens
 * the mini-cart. Categories collapse into a left drawer under `lg`.
 */
export function Navbar() {
  const { itemCount, openDrawer } = useCart();
  const { data: categories } = useCategories();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [term, setTerm] = useState('');

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = term.trim();
    setMenuOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const catLinkClass = ({ isActive }: { isActive: boolean }) =>
    clsx(
      'whitespace-nowrap text-sm font-medium tracking-wide transition-colors',
      isActive ? 'text-gold' : 'text-navy/80 hover:text-navy',
    );

  const CartButton = (
    <button
      type="button"
      onClick={openDrawer}
      aria-label={`Open cart, ${itemCount} item${itemCount === 1 ? '' : 's'}`}
      className="relative flex h-10 w-10 items-center justify-center rounded-md text-navy transition-colors hover:bg-navy/5"
    >
      <ShoppingCart className="h-5 w-5" />
      {itemCount > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold text-navy">
          {itemCount > 99 ? '99+' : itemCount}
        </span>
      )}
    </button>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-beige bg-ivory/95 backdrop-blur supports-[backdrop-filter]:bg-ivory/80">
      <Container className="flex h-16 items-center gap-3">
        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          className="flex h-10 w-10 items-center justify-center rounded-md text-navy transition-colors hover:bg-navy/5 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Logo className="shrink-0" />

        {/* Desktop search */}
        <form onSubmit={submitSearch} className="ml-auto hidden max-w-xs flex-1 lg:block">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40" />
            <Input
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search products…"
              className="pl-9"
              aria-label="Search products"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1 lg:ml-2">{CartButton}</div>
      </Container>

      {/* Desktop category bar */}
      <nav className="hidden border-t border-beige/70 lg:block">
        <Container className="flex h-11 items-center gap-6 overflow-x-auto">
          <NavLink to="/shop" end className={catLinkClass}>
            All Products
          </NavLink>
          {(categories ?? []).map((cat) => (
            <NavLink key={cat.id} to={`/shop/${cat.slug}`} className={catLinkClass}>
              {cat.name}
            </NavLink>
          ))}
        </Container>
      </nav>

      {/* Mobile drawer menu */}
      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} title="Menu" side="left">
        <form onSubmit={submitSearch} className="mb-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40" />
            <Input
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search products…"
              className="pl-9"
              aria-label="Search products"
            />
          </div>
        </form>
        <ul className="space-y-1">
          <li>
            <Link
              to="/shop"
              onClick={() => setMenuOpen(false)}
              className="block rounded-md px-3 py-2.5 text-sm font-medium text-navy hover:bg-navy/5"
            >
              All Products
            </Link>
          </li>
          {(categories ?? []).map((cat) => (
            <li key={cat.id}>
              <Link
                to={`/shop/${cat.slug}`}
                onClick={() => setMenuOpen(false)}
                className="block rounded-md px-3 py-2.5 text-sm font-medium text-navy hover:bg-navy/5"
              >
                {cat.name}
              </Link>
            </li>
          ))}
        </ul>
      </Drawer>
    </header>
  );
}

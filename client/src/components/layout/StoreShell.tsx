import { Outlet } from 'react-router-dom';

import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { FloatingCartButton } from './FloatingCartButton';
import { WhatsAppButton } from './WhatsAppButton';
import { CartDrawer } from './CartDrawer';

/**
 * Storefront layout shell used as the router's layout route. Wraps every page
 * with the sticky Navbar, the page `<Outlet/>`, the Footer, and the two fixed
 * floating actions (cart + WhatsApp). The mini-cart drawer is mounted once here
 * and driven by CartContext, so any Add-to-Cart anywhere opens the same drawer.
 */
export function StoreShell() {
  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <FloatingCartButton />
      <WhatsAppButton />
      <CartDrawer />
    </div>
  );
}

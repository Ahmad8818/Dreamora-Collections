import { ShoppingCart } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

import { useCart } from '../../features/cart/CartContext';

/**
 * Fixed quick-access cart button (mobile-first; complements the Navbar cart).
 * Appears only once the cart has items and opens the mini-cart drawer. Sits
 * above the WhatsApp button in the bottom-right stack.
 */
export function FloatingCartButton() {
  const { itemCount, openDrawer } = useCart();

  return (
    <AnimatePresence>
      {itemCount > 0 && (
        <motion.button
          type="button"
          onClick={openDrawer}
          aria-label={`Open cart, ${itemCount} item${itemCount === 1 ? '' : 's'}`}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          className="fixed bottom-24 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-navy text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          <ShoppingCart className="h-6 w-6" />
          <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-gold px-1.5 text-xs font-bold text-navy">
            {itemCount > 99 ? '99+' : itemCount}
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

/**
 * Reusable slide-in side panel (framer-motion) with a dimmed backdrop, Escape
 * to close, and body-scroll lock while open. The mini-cart composes this; kept
 * generic so any future panel can reuse it. Centered/confirm modals aren't
 * needed in Phase 8 (no destructive storefront actions yet).
 */
export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  side = 'right',
  widthClass = 'w-[min(26rem,100vw)]',
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  side?: 'right' | 'left';
  widthClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  const offscreen = side === 'right' ? '100%' : '-100%';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            className="absolute inset-0 bg-navy/40 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            className={`absolute inset-y-0 ${side === 'right' ? 'right-0' : 'left-0'} ${widthClass} flex flex-col bg-white shadow-2xl`}
            initial={{ x: offscreen }}
            animate={{ x: 0 }}
            exit={{ x: offscreen }}
            transition={{ type: 'tween', duration: 0.28, ease: 'easeInOut' }}
          >
            <header className="flex items-center justify-between border-b border-beige px-5 py-4">
              <h2 className="font-display text-lg text-navy">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="rounded-md p-1 text-charcoal/50 transition-colors hover:bg-navy/5 hover:text-charcoal"
              >
                <X className="h-5 w-5" />
              </button>
            </header>
            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
            {footer && <footer className="border-t border-beige px-5 py-4">{footer}</footer>}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

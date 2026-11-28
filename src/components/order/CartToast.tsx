import { AnimatePresence, motion } from 'motion/react';
import { Check, Heart, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../../context/CartContext.tsx';

export function CartToast() {
  const { toast, dismissToast, openDrawer, isDrawerOpen } = useCart();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-40 max-w-sm w-[calc(100%-2.5rem)]"
    >
      <AnimatePresence>
        {toast && !isDrawerOpen && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto flex items-center gap-3.5 p-3.5 rounded-xl bg-forest/95 backdrop-blur-md border border-accent-copper/55 shadow-2xl shadow-black/30"
          >
            <div className="w-10 h-10 rounded-md overflow-hidden bg-forest-inset border border-forest-border flex items-center justify-center shrink-0">
              {toast.image ? (
                <img
                  src={toast.image}
                  alt={toast.title}
                  className="w-full h-full object-cover"
                />
              ) : toast.actionType === 'saved' ? (
                <Heart className="w-4 h-4 text-accent-rose fill-accent-rose" />
              ) : (
                <Check className="w-4 h-4 text-accent-mint" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-ink truncate">
                {toast.title}
              </p>
              <p className="text-[11px] text-accent-mint truncate mt-0.5">
                {toast.subtitle}
              </p>
            </div>

            {toast.actionType === 'cart' && (
              <button
                type="button"
                onClick={() => {
                  dismissToast();
                  openDrawer();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded bg-accent-copper text-forest-dark hover:bg-accent-copper-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-3 h-3" />
                View Bag
              </button>
            )}

            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="p-1 text-ink-subtle hover:text-ink transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

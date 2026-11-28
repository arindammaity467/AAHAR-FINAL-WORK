import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../../context/CartContext.tsx';
import { formatPrice } from '../../utils/formatters.ts';
import { COMPLIMENTARY_BREAD_THRESHOLD } from '../../utils/orderHelpers.ts';
import { LuxuryImage } from '../ui/LuxuryImage.tsx';
import { Button } from '../ui/Button.tsx';

export function CartDrawer() {
  const {
    cartItems,
    totals,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  const progressPct = Math.min(
    100,
    Math.round((totals.subtotal / COMPLIMENTARY_BREAD_THRESHOLD) * 100),
  );

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Order Cart"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-forest-dark/75 backdrop-blur-[3px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className="relative z-10 w-full max-w-md bg-forest-inset h-full flex flex-col border-l border-forest-border shadow-2xl"
          >
            <div className="px-6 py-5 border-b border-forest-border flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-medium text-ink">
                  Your Order Bag
                </h2>
                <p className="text-xs text-ink-subtle tabular-nums mt-0.5">
                  {totals.itemCount} {totals.itemCount === 1 ? 'Dish' : 'Dishes'}{' '}
                  selected
                </p>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close order bag"
                className="w-10 h-10 inline-flex items-center justify-center rounded-md text-ink-subtle hover:text-ink hover:bg-forest-tint transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {cartItems.length > 0 && (
              <div className="px-6 py-3 bg-forest-soft/70 border-b border-forest-border space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  {totals.complimentaryBreadUnlocked ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-accent-mint">
                      <Check className="w-3.5 h-3.5" />
                      Complimentary Sourdough &amp; Truffle Butter included
                    </span>
                  ) : (
                    <span className="text-ink-muted">
                      Add{' '}
                      <span className="font-semibold text-accent-rose tabular-nums">
                        {formatPrice(totals.amountToComplimentaryBread)}
                      </span>{' '}
                      for complimentary truffle sourdough
                    </span>
                  )}
                  <span className="text-ink-subtle tabular-nums">
                    {progressPct}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-forest-dark overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ width: `${progressPct}%` }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full rounded-full bg-gradient-to-r from-accent-emerald to-accent-copper"
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cartItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                  <div className="w-12 h-12 rounded-full bg-forest border border-forest-border flex items-center justify-center text-accent-copper">
                    <ShoppingBag className="w-5 h-5" strokeWidth={1.75} />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-xl font-medium text-ink">
                      Your bag is empty
                    </h3>
                    <p className="text-sm text-ink-muted max-w-xs">
                      Add seasonal plates from our menu to prepare a delivery,
                      takeaway, or dine-in order.
                    </p>
                  </div>
                  <Link to="/menu" onClick={closeDrawer}>
                    <Button variant="primary" size="md">
                      Explore Menu
                    </Button>
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-forest-border">
                  <AnimatePresence initial={false}>
                    {cartItems.map(({ item, quantity, preparation }) => (
                      <motion.li
                        key={item.id}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 24 }}
                        transition={{ duration: 0.18 }}
                        className="py-4 flex gap-4"
                      >
                        <div className="w-20 h-16 rounded-md overflow-hidden bg-forest shrink-0 border border-forest-border">
                          <LuxuryImage
                            src={item.image}
                            alt={item.name}
                            fallbackTitle={item.name}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`/menu/${item.id}`}
                              onClick={closeDrawer}
                              className="font-display text-base font-medium text-ink hover:text-accent-rose truncate"
                            >
                              {item.name}
                            </Link>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.id)}
                              aria-label={`Remove ${item.name} from bag`}
                              className="text-ink-subtle hover:text-red-300 transition-colors p-1 shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <p className="text-xs text-ink-subtle mt-0.5">
                            {item.category} ·{' '}
                            <span className="tabular-nums text-ink-muted">
                              {formatPrice(item.price)}
                            </span>
                            {preparation && preparation !== "Chef's Standard" && (
                              <>
                                {' · '}
                                <span className="text-ink-muted">
                                  {preparation}
                                </span>
                              </>
                            )}
                          </p>

                          <div className="mt-3 flex items-center justify-between gap-3">
                            <div className="inline-flex items-center border border-forest-border rounded-md bg-forest">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, quantity - 1)
                                }
                                aria-label={`Decrease quantity of ${item.name}`}
                                className="w-8 h-8 inline-flex items-center justify-center text-accent-rose hover:bg-forest-tint transition-colors cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="px-2.5 text-xs font-medium text-ink tabular-nums">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, quantity + 1)
                                }
                                aria-label={`Increase quantity of ${item.name}`}
                                className="w-8 h-8 inline-flex items-center justify-center text-accent-rose hover:bg-forest-tint transition-colors cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <span className="text-sm font-semibold text-accent-rose tabular-nums">
                              {formatPrice(item.price * quantity)}
                            </span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="p-6 border-t border-forest-border bg-forest-dark space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between text-ink-muted">
                    <span>Subtotal</span>
                    <span className="tabular-nums">
                      {formatPrice(totals.subtotal)}
                    </span>
                  </div>
                  {totals.discountAmount > 0 && (
                    <div className="flex items-center justify-between text-accent-mint">
                      <span>Privilege ({totals.appliedCode})</span>
                      <span className="tabular-nums">
                        -{formatPrice(totals.discountAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-ink-muted">
                    <span>Restaurant GST (5%)</span>
                    <span className="tabular-nums">
                      {formatPrice(totals.gstAmount)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-forest-border flex items-center justify-between text-base font-semibold text-ink">
                    <span>Total Payable</span>
                    <span className="tabular-nums text-accent-rose">
                      {formatPrice(totals.total)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={clearCart}
                    className="px-3.5 py-2.5 text-xs font-medium text-ink-muted hover:text-red-300 border border-forest-border bg-forest rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Clear
                  </button>
                  <Link to="/order" onClick={closeDrawer} className="flex-1">
                    <Button variant="primary" size="md" className="w-full">
                      Proceed to Order
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

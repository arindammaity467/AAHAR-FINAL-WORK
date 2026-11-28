import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Clock,
  Flame,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Wine,
  X,
} from 'lucide-react';
import {
  PREPARATION_STYLES,
  type PreparationStyle,
} from '../../types/index.ts';
import { getRelatedDishes } from '../../utils/catalogHelpers.ts';
import { useCart } from '../../context/CartContext.tsx';
import { formatPrice } from '../../utils/formatters.ts';
import { LuxuryImage } from '../ui/LuxuryImage.tsx';
import { Button } from '../ui/Button.tsx';

export function DishQuickViewModal() {
  const {
    menuItems,
    quickViewItem,
    closeQuickView,
    addToCart,
    isSaved,
    toggleSaved,
    lastAddedId,
  } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [preparation, setPreparation] =
    useState<PreparationStyle>("Chef's Standard");

  useEffect(() => {
    setQuantity(1);
    setPreparation("Chef's Standard");
  }, [quickViewItem?.id]);

  useEffect(() => {
    if (!quickViewItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeQuickView();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickViewItem, closeQuickView]);

  const companion = quickViewItem
    ? (getRelatedDishes(menuItems, quickViewItem, 3).find(
        (d) => d.availability && d.category !== quickViewItem.category,
      ) ??
      getRelatedDishes(menuItems, quickViewItem, 1).find(
        (d) => d.availability,
      ))
    : undefined;

  return (
    <AnimatePresence>
      {quickViewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`${quickViewItem.name} quick view`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={closeQuickView}
            className="fixed inset-0 bg-forest-dark/75 backdrop-blur-[4px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-forest border border-accent-copper/45 rounded-xl shadow-2xl grid grid-cols-1 md:grid-cols-12"
          >
            <button
              type="button"
              onClick={closeQuickView}
              aria-label="Close dish preview"
              className="absolute top-3.5 right-3.5 z-20 w-9 h-9 inline-flex items-center justify-center rounded-md bg-forest-inset/90 border border-forest-border text-ink hover:text-accent-rose hover:border-accent-copper transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="md:col-span-5 relative aspect-[4/3] md:aspect-auto md:min-h-[380px] bg-forest-inset">
              <LuxuryImage
                src={quickViewItem.image}
                alt={quickViewItem.name}
                fallbackTitle={quickViewItem.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between space-y-5">
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle pr-10">
                  <span className="font-medium text-accent-rose">
                    {quickViewItem.category}
                  </span>
                  {quickViewItem.dietary &&
                    quickViewItem.dietary !== quickViewItem.category && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-accent-mint font-medium">
                          {quickViewItem.dietary}
                        </span>
                      </>
                    )}
                  {quickViewItem.prepTime && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3 text-accent-copper" />
                        {quickViewItem.prepTime}
                      </span>
                    </>
                  )}
                </div>

                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink leading-tight">
                    {quickViewItem.name}
                  </h2>
                  <div className="mt-2 flex items-baseline gap-3">
                    <span className="text-xl font-semibold text-accent-rose tabular-nums">
                      {formatPrice(quickViewItem.price)}
                    </span>
                    {quickViewItem.originNote && (
                      <span className="text-xs text-accent-copper-deep font-medium">
                        {quickViewItem.originNote}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm text-ink-muted leading-relaxed">
                  {quickViewItem.description}
                </p>

                {quickViewItem.pairingNote && (
                  <div className="bg-forest-soft border border-accent-emerald/55 rounded-md p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-accent-mint mb-1">
                      <Wine className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Sommelier Pairing Note</span>
                    </div>
                    <p className="font-editorial italic text-base text-ink">
                      {quickViewItem.pairingNote}
                    </p>
                  </div>
                )}

                {quickViewItem.availability && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-ink-soft">
                      <Flame className="w-3.5 h-3.5 text-accent-copper" />
                      <span>Kitchen Preparation</span>
                    </div>
                    <div
                      role="group"
                      aria-label="Kitchen preparation preference"
                      className="grid grid-cols-2 gap-1.5"
                    >
                      {PREPARATION_STYLES.map((style) => {
                        const active = preparation === style;
                        return (
                          <button
                            key={style}
                            type="button"
                            onClick={() => setPreparation(style)}
                            aria-pressed={active}
                            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border text-left transition-colors whitespace-nowrap truncate cursor-pointer ${
                              active
                                ? 'bg-accent-emerald text-ink-soft border-accent-emerald'
                                : 'bg-forest-inset text-ink-muted border-forest-border hover:border-accent-copper/60 hover:text-ink'
                            }`}
                          >
                            {style}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-forest-border space-y-3">
                {quickViewItem.availability ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex items-center border border-forest-border rounded-md bg-forest-inset h-10">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                        className="w-9 h-full inline-flex items-center justify-center text-accent-rose hover:bg-forest-tint cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold text-ink tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                        aria-label="Increase quantity"
                        className="w-9 h-full inline-flex items-center justify-center text-accent-rose hover:bg-forest-tint cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <Button
                      variant={
                        lastAddedId === quickViewItem.id ? 'gold' : 'primary'
                      }
                      size="md"
                      onClick={() =>
                        addToCart(quickViewItem, quantity, preparation)
                      }
                      className="flex-1 h-10"
                    >
                      {lastAddedId === quickViewItem.id ? (
                        <>
                          <Check className="w-4 h-4" />
                          Added to Bag
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-4 h-4" />
                          Add · {formatPrice(quickViewItem.price * quantity)}
                        </>
                      )}
                    </Button>

                    <button
                      type="button"
                      onClick={() => toggleSaved(quickViewItem.id)}
                      aria-label={
                        isSaved(quickViewItem.id)
                          ? 'Remove from saved'
                          : 'Save dish'
                      }
                      aria-pressed={isSaved(quickViewItem.id)}
                      className={`w-10 h-10 inline-flex items-center justify-center rounded-md border transition-colors cursor-pointer ${
                        isSaved(quickViewItem.id)
                          ? 'bg-accent-copper/15 border-accent-rose/70 text-accent-rose'
                          : 'bg-forest-tint border-forest-border text-ink-muted hover:border-accent-copper/70 hover:text-accent-rose'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isSaved(quickViewItem.id) ? 'fill-accent-rose' : ''
                        }`}
                      />
                    </button>
                  </div>
                ) : (
                  <p className="text-xs font-medium text-red-300">
                    This seasonal dish is currently paused from evening service.
                  </p>
                )}

                {companion && quickViewItem.availability && (
                  <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-md bg-forest-inset border border-forest-border text-xs">
                    <div className="min-w-0">
                      <span className="text-ink-subtle">
                        Recommended Pairing:{' '}
                      </span>
                      <span className="font-medium text-ink truncate">
                        {companion.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => addToCart(companion, 1)}
                      className="font-semibold text-accent-rose hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      + Add {formatPrice(companion.price)}
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs">
                  <span className="text-ink-subtle">Exclusive of 5% GST</span>
                  <Link
                    to={`/menu/${quickViewItem.id}`}
                    onClick={closeQuickView}
                    className="inline-flex items-center gap-1 font-medium text-accent-rose hover:text-ink transition-colors"
                  >
                    Open Full Dish Page
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

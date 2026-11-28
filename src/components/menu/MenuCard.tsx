import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, Heart, Minus, Plus, Wine } from 'lucide-react';
import type { MenuItem } from '../../types/index.ts';
import { formatPrice } from '../../utils/formatters.ts';
import { useCart } from '../../context/CartContext.tsx';
import { LuxuryImage } from '../ui/LuxuryImage.tsx';

interface MenuCardProps {
  item: MenuItem;
}

export function MenuCard({ item }: MenuCardProps) {
  const {
    cartItems,
    lastAddedId,
    addToCart,
    updateQuantity,
    isSaved,
    toggleSaved,
    openQuickView,
  } = useCart();
  const inCartEntry = cartItems.find((entry) => entry.item.id === item.id);
  const justAdded = lastAddedId === item.id;
  const saved = isSaved(item.id);

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="group flex flex-col bg-forest border border-forest-border rounded-xl overflow-hidden shadow-md transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-accent-copper/75 hover:shadow-lg"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-forest-inset">
        <Link to={`/menu/${item.id}`} className="block w-full h-full">
          <LuxuryImage
            src={item.image}
            alt={item.name}
            fallbackTitle={item.name}
            className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/85 via-obsidian/25 to-transparent opacity-35 group-hover:opacity-90 transition-opacity duration-300"
          />
          {item.pairingNote && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3.5 bottom-3 translate-y-1.5 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-250 ease-[cubic-bezier(0.16,1,0.3,1)]"
            >
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-accent-rose">
                <Wine className="w-3 h-3 shrink-0" />
                <span className="truncate">{item.pairingNote}</span>
              </p>
            </div>
          )}
        </Link>

        <motion.button
          type="button"
          whileTap={{ scale: 0.88 }}
          animate={saved ? { scale: [1, 1.18, 1] } : { scale: 1 }}
          transition={{ duration: 0.22 }}
          onClick={() => toggleSaved(item.id)}
          aria-label={
            saved ? `Remove ${item.name} from saved` : `Save ${item.name}`
          }
          aria-pressed={saved}
          className={`absolute top-3 right-3 w-9 h-9 inline-flex items-center justify-center rounded-md border backdrop-blur-md transition-colors duration-200 cursor-pointer ${
            saved
              ? 'bg-accent-copper/15 border-accent-rose/70 text-accent-rose shadow-sm'
              : 'bg-forest-inset/80 border-forest-border text-ink-muted hover:text-accent-rose hover:border-accent-copper/70'
          }`}
        >
          <Heart className={`w-4 h-4 ${saved ? 'fill-accent-rose' : ''}`} />
        </motion.button>
      </div>

      <div className="p-6 flex-1 flex flex-col">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-subtle mb-2.5">
          <span className="font-medium text-accent-rose">{item.category}</span>
          {item.dietary && item.dietary !== item.category && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-accent-mint font-medium">{item.dietary}</span>
            </>
          )}
          {item.prepTime && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{item.prepTime}</span>
            </>
          )}
          {item.featured && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-accent-copper font-medium">Signature</span>
            </>
          )}
        </div>

        <h3 className="font-display text-xl font-medium text-ink leading-snug tracking-[-0.01em] mb-2">
          <Link
            to={`/menu/${item.id}`}
            className="hover:text-accent-rose transition-colors"
          >
            {item.name}
          </Link>
        </h3>

        <p className="text-sm text-ink-muted leading-relaxed line-clamp-2 mb-5 flex-1">
          {item.description}
        </p>

        <div className="pt-4 border-t border-forest-border flex items-center justify-between gap-2.5">
          <span className="text-lg font-semibold text-accent-rose tabular-nums tracking-tight">
            {formatPrice(item.price)}
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openQuickView(item)}
              aria-label={`Quick view ${item.name}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink border border-forest-border hover:border-accent-copper/70 bg-forest-tint hover:bg-forest-tint rounded-md px-2.5 py-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-accent-copper" />
              Quick View
            </button>

            {item.availability ? (
              <AnimatePresence mode="wait" initial={false}>
                {inCartEntry ? (
                  <motion.div
                    key="stepper"
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    transition={{ duration: 0.15 }}
                    role="group"
                    aria-label={`Quantity controls for ${item.name}`}
                    className={`inline-flex items-center rounded-md border overflow-hidden transition-colors ${
                      justAdded
                        ? 'bg-accent-copper text-forest-dark border-accent-rose shadow-sm'
                        : 'bg-forest-tint text-ink border-accent-copper/75'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(item.id, inCartEntry.quantity - 1)
                      }
                      aria-label={`Decrease quantity of ${item.name}`}
                      className={`w-8 h-8 inline-flex items-center justify-center transition-colors cursor-pointer ${
                        justAdded
                          ? 'hover:bg-accent-copper-hover text-forest-dark'
                          : 'hover:bg-forest-tint text-accent-rose'
                      }`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <motion.span
                      key={inCartEntry.quantity}
                      initial={{ scale: 0.85 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.14 }}
                      className="px-2.5 text-xs font-semibold tabular-nums min-w-[1.5rem] text-center"
                    >
                      {inCartEntry.quantity}
                    </motion.span>
                    <button
                      type="button"
                      onClick={() => addToCart(item, 1)}
                      aria-label={`Increase quantity of ${item.name}`}
                      className={`w-8 h-8 inline-flex items-center justify-center transition-colors cursor-pointer ${
                        justAdded
                          ? 'hover:bg-accent-copper-hover text-forest-dark'
                          : 'hover:bg-forest-tint text-accent-rose'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                ) : (
                  <motion.button
                    key="add-btn"
                    type="button"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.15 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => addToCart(item, 1)}
                    aria-label={`Add ${item.name} to cart`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border bg-accent-copper text-forest-dark border-accent-copper hover:bg-accent-copper-hover hover:border-accent-copper-hover shadow-sm hover:shadow-md transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-forest-dark" />
                    Add to Cart
                  </motion.button>
                )}
              </AnimatePresence>
            ) : (
              <span className="text-xs font-medium text-red-300 whitespace-nowrap px-2">
                Seasonal Pause
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}

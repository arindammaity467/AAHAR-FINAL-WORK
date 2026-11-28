import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Clock,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Wine,
} from 'lucide-react';
import {
  PREPARATION_STYLES,
  type PreparationStyle,
} from '../types/index.ts';
import { formatPrice } from '../utils/formatters.ts';
import { getRelatedDishes } from '../utils/catalogHelpers.ts';
import { useCart } from '../context/CartContext.tsx';
import { LuxuryImage } from '../components/ui/LuxuryImage.tsx';
import { Button } from '../components/ui/Button.tsx';
import { MenuCard } from '../components/menu/MenuCard.tsx';
import { ReviewSection } from '../components/reviews/ReviewSection.tsx';

export function MenuDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { menuItems, addToCart, openDrawer, lastAddedId, isSaved, toggleSaved } =
    useCart();
  const item = menuItems.find((entry) => entry.id === id);
  const [quantity, setQuantity] = useState(1);
  const [preparation, setPreparation] =
    useState<PreparationStyle>("Chef's Standard");

  if (!item) {
    return (
      <div className="py-20 bg-forest-dark">
        <div className="max-w-xl mx-auto px-4 text-center bg-forest border border-forest-border rounded-lg p-10">
          <h1 className="font-display text-3xl font-medium text-ink mb-3">
            Dish Not Found
          </h1>
          <p className="text-sm text-ink-muted mb-6">
            This plate is not currently listed on our seasonal menu. Explore the
            full evening selection instead.
          </p>
          <Link to="/menu">
            <Button variant="primary" size="md">
              <ArrowLeft className="w-4 h-4" />
              Back to Menu
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const relatedDishes = getRelatedDishes(menuItems, item, 3);
  const justAdded = lastAddedId === item.id;
  const saved = isSaved(item.id);

  return (
    <div className="bg-forest-dark">
      <div className="py-12 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb Navigation */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle mb-8"
          >
            <Link
              to="/menu"
              className="inline-flex items-center gap-1.5 font-medium text-accent-rose hover:text-ink transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Explore Menu
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              to={`/menu?category=${encodeURIComponent(item.category)}`}
              className="hover:text-ink transition-colors whitespace-nowrap"
            >
              {item.category}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink truncate max-w-xs">
              {item.name}
            </span>
          </nav>

          {/* Main Dish Showcase */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-6">
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-accent-copper/35 bg-forest shadow-xl">
                <LuxuryImage
                  src={item.image}
                  alt={item.name}
                  fallbackTitle={item.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                <span className="font-medium text-accent-rose">
                  {item.category}
                </span>
                {item.dietary && item.dietary !== item.category && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-accent-mint font-medium">
                      {item.dietary}
                    </span>
                  </>
                )}
                {item.prepTime && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-accent-copper" />
                      {item.prepTime}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span
                  className={
                    item.availability
                      ? 'text-accent-rose font-medium'
                      : 'text-red-300 font-medium'
                  }
                >
                  {item.availability ? 'Available Tonight' : 'Seasonal Pause'}
                </span>
                {item.featured && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-accent-copper font-medium">
                      Chef Signature
                    </span>
                  </>
                )}
              </div>

              <div className="space-y-3">
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-medium tracking-[-0.015em] text-ink leading-tight text-balance">
                  {item.name}
                </h1>
                <div className="flex flex-wrap items-baseline gap-3">
                  <p className="text-2xl sm:text-3xl font-semibold text-accent-rose tabular-nums">
                    {formatPrice(item.price)}
                  </p>
                  <span className="text-xs text-ink-subtle">
                    Exclusive of 5% GST
                  </span>
                  {item.originNote && (
                    <>
                      <span aria-hidden="true" className="text-ink-subtle">
                        ·
                      </span>
                      <span className="text-xs font-medium text-accent-copper">
                        {item.originNote}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <p className="text-base text-ink-muted leading-relaxed">
                {item.description}
              </p>

              {item.pairingNote && (
                <div className="bg-forest-soft border border-accent-emerald/55 rounded-lg p-5">
                  <div className="flex items-center gap-2 text-xs font-medium text-accent-mint mb-1.5">
                    <Wine className="w-4 h-4 text-accent-mint" strokeWidth={1.75} />
                    <span>Sommelier Pairing Note</span>
                  </div>
                  <p className="font-editorial italic text-lg text-ink">
                    {item.pairingNote}
                  </p>
                </div>
              )}

              {/* Kitchen Preparation Preference */}
              {item.availability && (
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-ink-soft">
                    Kitchen Preparation Preference
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {PREPARATION_STYLES.map((style) => {
                      const active = preparation === style;
                      return (
                        <button
                          key={style}
                          type="button"
                          onClick={() => setPreparation(style)}
                          aria-pressed={active}
                          className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-accent-emerald text-ink-soft border-accent-emerald'
                              : 'bg-forest text-ink-muted border-forest-border hover:border-accent-copper/60 hover:text-ink'
                          }`}
                        >
                          {style}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Contiguous Purchase & Quantity Module */}
              <div className="pt-2 space-y-3">
                {item.availability ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center border border-forest-border rounded-md bg-forest h-11">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                        className="w-10 h-full inline-flex items-center justify-center text-accent-rose hover:bg-forest-tint transition-colors cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="px-3 text-sm font-semibold text-ink tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                        aria-label="Increase quantity"
                        className="w-10 h-full inline-flex items-center justify-center text-accent-rose hover:bg-forest-tint transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <Button
                      variant={justAdded ? 'gold' : 'primary'}
                      size="md"
                      onClick={() => addToCart(item, quantity, preparation)}
                      className="h-11"
                    >
                      {justAdded ? (
                        <>
                          <Check className="w-4 h-4" />
                          Added to Bag
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-4 h-4" />
                          Add to Cart · {formatPrice(item.price * quantity)}
                        </>
                      )}
                    </Button>

                    <Button
                      variant="secondary"
                      size="md"
                      onClick={openDrawer}
                      className="h-11"
                    >
                      View Bag
                    </Button>

                    <button
                      type="button"
                      onClick={() => toggleSaved(item.id)}
                      aria-label={saved ? 'Remove from saved' : 'Save dish'}
                      aria-pressed={saved}
                      className={`w-11 h-11 inline-flex items-center justify-center rounded-md border transition-colors cursor-pointer ${
                        saved
                          ? 'bg-red-950 border-accent-rose/70 text-accent-rose'
                          : 'bg-forest border-forest-border text-ink-muted hover:border-accent-copper/70 hover:text-accent-rose'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${saved ? 'fill-accent-rose' : ''}`}
                      />
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-red-300 font-medium">
                    This seasonal dish is currently paused from evening service.
                  </p>
                )}

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <Link to={`/menu?category=${encodeURIComponent(item.category)}`}>
                    <Button variant="ghost" size="sm">
                      More in {item.category}
                    </Button>
                  </Link>
                  <Link to="/about#contact">
                    <Button variant="ghost" size="sm">
                      Reserve Table
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Related Dishes */}
          <section className="mt-16 pt-12 border-t border-forest-border">
            <div className="flex items-center justify-between gap-4 mb-8">
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink">
                Accompanying Courses
              </h2>
              <Link
                to="/menu"
                className="text-sm font-medium text-accent-rose hover:text-ink transition-colors whitespace-nowrap"
              >
                All {menuItems.length} Dishes
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {relatedDishes.map((related) => (
                <MenuCard key={related.id} item={related} />
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Dish Reviews */}
      <ReviewSection dishId={item.id} dishName={item.name} />
    </div>
  );
}

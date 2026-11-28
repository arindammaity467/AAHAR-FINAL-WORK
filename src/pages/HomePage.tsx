import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, ShoppingBag, Wine } from 'lucide-react';
import { Button } from '../components/ui/Button.tsx';
import { LuxuryImage } from '../components/ui/LuxuryImage.tsx';
import { MenuCard } from '../components/menu/MenuCard.tsx';
import { ReviewSection } from '../components/reviews/ReviewSection.tsx';
import {
  CATEGORY_SHOWCASE,
  CURATED_TASTING_TRIO_IDS,
} from '../data/seedCatalog.ts';
import { MENU_CATEGORIES, type MenuCategory } from '../types/index.ts';
import {
  getCategoryCounts,
  getCuratedTrio,
} from '../utils/catalogHelpers.ts';
import { formatPrice } from '../utils/formatters.ts';
import { useCart } from '../context/CartContext.tsx';

type HomeCategoryTab = 'All' | MenuCategory;

export function HomePage() {
  const [selectedHomeCategory, setSelectedHomeCategory] =
    useState<HomeCategoryTab>('All');
  const { menuItems, addMultipleToCart } = useCart();
  const categoryCounts = getCategoryCounts(menuItems);
  const curatedTrio = getCuratedTrio(menuItems, CURATED_TASTING_TRIO_IDS);
  const trioTotal = curatedTrio.reduce((sum, item) => sum + item.price, 0);

  const visibleMenuItems = useMemo(
    () =>
      selectedHomeCategory === 'All'
        ? menuItems
        : menuItems.filter((dish) => dish.category === selectedHomeCategory),
    [selectedHomeCategory, menuItems],
  );

  return (
    <div>
      {/* Section 1: Luxury Midnight-Emerald Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-forest-dark via-forest-inset to-forest-dark text-ink border-b border-accent-copper/25">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-[480px] h-[480px] rounded-full bg-accent-emerald/22 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 w-[420px] h-[420px] rounded-full bg-accent-copper/14 blur-3xl"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center space-y-6"
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="w-8 h-px bg-accent-copper shrink-0"
                />
                <p className="text-xs font-medium tracking-[0.04em] text-accent-rose">
                  East Kolkata Township · Seasonal Fine Dining
                </p>
              </div>

              <h1 className="font-display text-[clamp(2.35rem,4vw,3.75rem)] font-medium leading-[1.08] tracking-[-0.015em] text-ink text-balance">
                Architectural cuisine shaped by fire, cellar, and season.
              </h1>

              <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-xl">
                Every evening at AAHAR celebrates coastal harvests, dry-aged
                heritage cuts, and forty-yolk hand-cut pasta—composed with quiet
                precision in our East Kolkata dining room.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link to="/menu">
                  <Button variant="gold" size="lg">
                    Explore Menu
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link
                  to="/order"
                  className="group inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-ink hover:text-accent-rose transition-colors whitespace-nowrap shrink-0"
                >
                  Order Online
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="group h-full min-h-[280px] sm:min-h-[360px] lg:min-h-[430px] rounded-xl overflow-hidden border border-accent-copper/40 bg-forest-inset shadow-xl">
                <LuxuryImage
                  src="/src/assets/images/hero_luxury_dining_1795091046766.jpg"
                  alt="Signature tasting course on fluted cream porcelain with crystal Bordeaux stemware and emerald velvet dining room"
                  fallbackTitle="Grand Tasting Symphony"
                  className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Section 2: Complete Menu Repertoire with Dynamic Live Course Switcher */}
      <section className="py-20 lg:py-24 bg-forest-inset">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-6 border-b border-forest-border">
            <div>
              <p className="text-xs font-medium tracking-wide text-accent-copper mb-2">
                Chef&apos;s Full Selection · Prices in INR (₹)
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.01em] text-ink text-balance">
                Complete Evening Menu
              </h2>
            </div>
            <Link
              to="/menu"
              className="group inline-flex items-center gap-2 text-sm font-medium text-accent-rose hover:text-ink transition-colors whitespace-nowrap shrink-0"
            >
              Filter &amp; Search Menu
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>

          {/* Interactive 4-Category Live Switcher */}
          <div
            role="tablist"
            aria-label="Filter evening menu courses"
            className="mb-8 flex flex-wrap items-center gap-2"
          >
            {(['All', ...MENU_CATEGORIES] as const).map((cat) => {
              const active = selectedHomeCategory === cat;
              const count =
                cat === 'All' ? menuItems.length : (categoryCounts[cat] ?? 0);
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedHomeCategory(cat)}
                  className={`relative px-4 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-forest-dark border-transparent font-semibold'
                      : 'bg-forest text-ink-muted border-forest-border hover:text-ink hover:border-accent-copper/60'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="home-course-pill"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-md bg-accent-copper shadow-md"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 tabular-nums">
                    {cat === 'All' ? `All Dishes (${count})` : `${cat} (${count})`}
                  </span>
                </button>
              );
            })}
          </div>

          <motion.div
            layout
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
          >
            {visibleMenuItems.map((dish) => (
              <MenuCard key={dish.id} item={dish} />
            ))}
          </motion.div>
        </div>
      </section>

      {/* Section 3: Sommelier's Curated Three-Course Tasting Trio */}
      {curatedTrio.length === 3 && (
        <section className="py-20 lg:py-24 bg-forest-dark border-y border-forest-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-gradient-to-br from-forest-soft via-forest-inset to-forest-inset text-ink border border-accent-copper/45 rounded-xl p-8 sm:p-12 shadow-xl">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-accent-copper/22">
                <div className="space-y-2.5">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-accent-rose">
                    <Wine className="w-4 h-4 text-accent-copper" strokeWidth={1.75} />
                    <span>Sommelier&apos;s Evening Pairing</span>
                  </div>
                  <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.01em] text-ink text-balance">
                    The Three-Course Kolkata Tasting Trio
                  </h2>
                  <p className="text-sm text-ink-muted max-w-2xl leading-relaxed">
                    A balanced progression from wood-fired burrata and dry-pack
                    Hokkaido scallops to 24-karat Bronte pistachio patisserie—ready
                    to add to your order bag in one click.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  <div className="text-left lg:text-right">
                    <p className="text-xs text-ink-muted">Complete Trio</p>
                    <p className="text-2xl font-semibold text-accent-rose tabular-nums">
                      {formatPrice(trioTotal)}
                    </p>
                  </div>
                  <Button
                    variant="gold"
                    size="md"
                    onClick={() => addMultipleToCart(curatedTrio)}
                  >
                    <ShoppingBag className="w-4 h-4" />
                    Add Complete Trio to Bag
                  </Button>
                </div>
              </div>

              <div className="pt-8 grid grid-cols-1 md:grid-cols-3 gap-8">
                {curatedTrio.map((course, index) => (
                  <Link
                    key={course.id}
                    to={`/menu/${course.id}`}
                    className="group flex items-start gap-4 p-5 rounded-lg bg-forest-inset/90 border border-accent-copper/25 shadow-sm hover:border-accent-rose hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
                  >
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-forest-dark shrink-0 border border-accent-copper/20">
                      <LuxuryImage
                        src={course.image}
                        alt={course.name}
                        fallbackTitle={course.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs font-medium text-accent-copper tabular-nums">
                        Course 0{index + 1} · {course.category}
                      </p>
                      <h3 className="font-display text-lg font-medium text-ink group-hover:text-accent-rose truncate transition-colors">
                        {course.name}
                      </h3>
                      <p className="text-xs text-ink-subtle truncate">
                        {course.originNote}
                      </p>
                      <p className="text-sm font-semibold text-accent-rose tabular-nums pt-0.5">
                        {formatPrice(course.price)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section 4: Culinary Categories */}
      <section className="py-20 lg:py-24 bg-forest-inset border-b border-forest-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium tracking-wide text-accent-copper mb-2">
                The Repertoire
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.01em] text-ink text-balance">
                Explore by Culinary Category
              </h2>
            </div>
            <p className="text-sm text-ink-muted max-w-md">
              Select any course to filter our seasonal menu in Indian Rupees
              and inspect sommelier pairings.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {CATEGORY_SHOWCASE.map((entry) => {
              const count = categoryCounts[entry.category] ?? 0;
              return (
                <Link
                  key={entry.category}
                  to={`/menu?category=${encodeURIComponent(entry.category)}`}
                  className="group bg-forest border border-forest-border rounded-xl overflow-hidden shadow-md transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-accent-copper/75 hover:shadow-lg"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-forest-inset">
                    <LuxuryImage
                      src={entry.image}
                      alt={entry.category}
                      fallbackTitle={entry.category}
                      className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.035]"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-baseline justify-between gap-2 mb-1">
                      <h3 className="font-display text-lg font-medium text-ink group-hover:text-accent-rose transition-colors">
                        {entry.category}
                      </h3>
                      <span className="text-xs text-accent-copper tabular-nums shrink-0">
                        {count} {count === 1 ? 'Dish' : 'Dishes'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-ink-muted">{entry.subtitle}</p>
                      <ArrowRight className="w-3.5 h-3.5 text-accent-copper opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 shrink-0" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 5: Restaurant Story */}
      <section className="py-20 lg:py-24 bg-forest-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6">
              <div className="group h-full min-h-[300px] rounded-xl overflow-hidden border border-accent-copper/35 bg-forest shadow-xl">
                <LuxuryImage
                  src="/src/assets/images/story_dining_room_1794999618593.jpg"
                  alt="Warm candlelight inside the AAHAR East Kolkata dining room"
                  fallbackTitle="East Kolkata Dining Room"
                  className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                />
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-medium tracking-wide text-accent-mint">
                  Our Philosophy
                </p>
                <div className="w-12 h-px bg-accent-copper" aria-hidden="true" />
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.01em] text-ink leading-tight text-balance">
                Quiet hospitality rooted in patience, craft, and provenance.
              </h2>
              <p className="text-base text-ink-muted leading-relaxed">
                Founded as an intimate thirty-eight seat dining room in East
                Kolkata Township, AAHAR balances classic European technique
                with modern hearth cooking. Every broth simmers for twenty-four
                hours, every pasta ribbon is rolled each afternoon, and every
                pouring in our cellar is selected with care.
              </p>
              <p className="font-editorial italic text-xl text-accent-rose">
                &ldquo;Luxury on the plate begins long before service—with
                respect for growers, fishermen, and the rhythm of the
                table.&rdquo;
              </p>

              <div className="pt-4 border-t border-forest-border grid grid-cols-2 gap-6">
                <div>
                  <p className="font-display text-lg font-medium text-ink tabular-nums">
                    38 Intimate Seats
                  </p>
                  <p className="text-xs text-ink-subtle mt-0.5">
                    East Kolkata Township Dining
                  </p>
                </div>
                <div>
                  <p className="font-display text-lg font-medium text-ink tabular-nums">
                    Tue – Sun · 5:30 – 11 PM
                  </p>
                  <p className="text-xs text-ink-subtle mt-0.5">
                    Evening Dining &amp; Takeaway
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link to="/about">
                  <Button variant="primary" size="md">
                    Read Our Story
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link to="/about#contact">
                  <Button variant="secondary" size="md">
                    Reserve a Table
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: Guest Reviews */}
      <ReviewSection />
    </div>
  );
}

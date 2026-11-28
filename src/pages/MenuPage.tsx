import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpDown,
  Clock,
  Eye,
  Heart,
  LayoutGrid,
  List,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  DIETARY_PROFILES,
  MENU_CATEGORIES,
  type DietaryProfile,
  type MenuCategory,
  type PriceTierFilter,
} from '../types/index.ts';
import { filterMenuItems, formatPrice } from '../utils/formatters.ts';
import { MenuCard } from '../components/menu/MenuCard.tsx';
import { LuxuryImage } from '../components/ui/LuxuryImage.tsx';
import { Button } from '../components/ui/Button.tsx';
import { useCart } from '../context/CartContext.tsx';

type CategoryFilter = MenuCategory | 'All';
type DietaryFilter = DietaryProfile | 'All';
type SortOption = 'featured' | 'price-asc' | 'price-desc';
type ViewMode = 'grid' | 'list';

function isValidCategory(value: string | null): value is MenuCategory {
  return Boolean(
    value && (MENU_CATEGORIES as readonly string[]).includes(value),
  );
}

export function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialParam = searchParams.get('category');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const {
    menuItems,
    savedIds,
    cartItems,
    addToCart,
    addMultipleToCart,
    updateQuantity,
    openQuickView,
    toggleSaved,
    isSaved,
  } = useCart();

  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>(
    isValidCategory(initialParam) ? initialParam : 'All',
  );
  const [selectedDietary, setSelectedDietary] = useState<DietaryFilter>('All');
  const [priceTier, setPriceTier] = useState<PriceTierFilter>('all');
  const [expressPrepOnly, setExpressPrepOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  useEffect(() => {
    const param = searchParams.get('category');
    if (isValidCategory(param)) {
      setSelectedCategory(param);
    } else if (param === null) {
      setSelectedCategory('All');
    }
  }, [searchParams]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleCategoryChange = (category: CategoryFilter) => {
    setSelectedCategory(category);
    if (category === 'All') {
      searchParams.delete('category');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ category }, { replace: true });
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setAvailableOnly(false);
    setSelectedDietary('All');
    setPriceTier('all');
    setExpressPrepOnly(false);
    setSavedOnly(false);
    setSortBy('featured');
    handleCategoryChange('All');
  };

  const filteredItems = useMemo(() => {
    const filtered = filterMenuItems(menuItems, {
      search: searchQuery,
      category: selectedCategory,
      availableOnly,
      dietary: selectedDietary,
      savedIds,
      savedOnly,
      priceTier,
      maxPrepMinutes: expressPrepOnly ? 20 : null,
    });
    if (sortBy === 'price-asc') {
      return [...filtered].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...filtered].sort((a, b) => b.price - a.price);
    }
    return filtered;
  }, [
    menuItems,
    searchQuery,
    selectedCategory,
    availableOnly,
    selectedDietary,
    savedIds,
    savedOnly,
    priceTier,
    expressPrepOnly,
    sortBy,
  ]);

  const savedAvailableItems = useMemo(
    () =>
      menuItems.filter((item) => savedIds.includes(item.id) && item.availability),
    [menuItems, savedIds],
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedCategory !== 'All' ||
    selectedDietary !== 'All' ||
    priceTier !== 'all' ||
    expressPrepOnly ||
    savedOnly ||
    availableOnly ||
    sortBy !== 'featured';

  return (
    <div className="py-14 lg:py-20 bg-forest-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-forest-border">
          <div>
            <p className="text-xs font-medium tracking-wide text-accent-mint mb-2">
              Curated Evening Repertoire · Prices in INR (₹)
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-[-0.015em] text-ink text-balance">
              Explore Our Menu
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {savedAvailableItems.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => addMultipleToCart(savedAvailableItems)}
              >
                <ShoppingBag className="w-3.5 h-3.5 text-accent-copper" />
                Add {savedAvailableItems.length} Saved to Bag
              </Button>
            )}
            <p className="text-sm text-ink-muted tabular-nums">
              Showing {filteredItems.length} of {menuItems.length} Dishes
            </p>
          </div>
        </div>

        {/* Grounded SaaS Command Toolbar */}
        <div className="mt-8 bg-forest border border-forest-border rounded-xl p-5 sm:p-6 space-y-4 shadow-md">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
            <div className="relative flex-1">
              <label htmlFor="menu-search" className="sr-only">
                Search menu items
              </label>
              <Search
                aria-hidden="true"
                className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                ref={searchInputRef}
                id="menu-search"
                type="text"
                role="searchbox"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes, ingredients, provenance, or courses... (Press /)"
                className="w-full pl-10 pr-10 py-2.5 text-sm bg-forest-inset border border-forest-border rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:border-accent-copper focus:bg-forest-inset transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-ink cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="relative">
                <label htmlFor="menu-sort" className="sr-only">
                  Sort dishes
                </label>
                <ArrowUpDown
                  aria-hidden="true"
                  className="w-3.5 h-3.5 text-accent-copper absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <select
                  id="menu-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="pl-9 pr-8 py-2.5 text-sm font-medium bg-forest-inset border border-forest-border rounded-md text-ink focus:outline-none focus:border-accent-copper transition-colors cursor-pointer"
                >
                  <option value="featured">Curated Order</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>

              <div>
                <label htmlFor="menu-price-tier" className="sr-only">
                  Filter by price tier
                </label>
                <select
                  id="menu-price-tier"
                  value={priceTier}
                  onChange={(e) =>
                    setPriceTier(e.target.value as PriceTierFilter)
                  }
                  className="px-3.5 py-2.5 text-sm font-medium bg-forest-inset border border-forest-border rounded-md text-ink focus:outline-none focus:border-accent-copper transition-colors cursor-pointer"
                >
                  <option value="all">All Prices (₹)</option>
                  <option value="under-1200">Under ₹1,200</option>
                  <option value="1200-2500">₹1,200 – ₹2,500</option>
                  <option value="over-2500">₹2,500+</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setExpressPrepOnly((prev) => !prev)}
                aria-pressed={expressPrepOnly}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium rounded-md border transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  expressPrepOnly
                    ? 'bg-accent-emerald text-ink-soft border-accent-emerald'
                    : 'bg-forest-inset text-ink-soft border-forest-border hover:border-accent-copper/70'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-accent-copper" />
                Under 20m
              </button>

              <button
                type="button"
                onClick={() => setAvailableOnly((prev) => !prev)}
                aria-pressed={availableOnly}
                className={`px-3.5 py-2.5 text-sm font-medium rounded-md border transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  availableOnly
                    ? 'bg-accent-copper text-forest-dark border-accent-copper'
                    : 'bg-forest-inset text-ink-soft border-forest-border hover:border-accent-copper/70'
                }`}
              >
                Available Only
              </button>

              <button
                type="button"
                onClick={() => setSavedOnly((prev) => !prev)}
                aria-pressed={savedOnly}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium rounded-md border transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  savedOnly
                    ? 'bg-accent-emerald text-ink-soft border-accent-emerald'
                    : 'bg-forest-inset text-ink-soft border-forest-border hover:border-accent-mint/60'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    savedOnly ? 'fill-ink-soft' : 'text-accent-rose'
                  }`}
                />
                <span className="tabular-nums">Saved ({savedIds.length})</span>
              </button>
            </div>
          </div>

          {/* Dedicated Full-Width Category Tab Row + View Switch */}
          <div className="pt-4 border-t border-forest-border flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filter menu by culinary category"
              className="flex flex-wrap items-center gap-2"
            >
              {(['All', ...MENU_CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleCategoryChange(cat)}
                    className={`relative px-3.5 py-2 text-xs font-medium rounded-md border transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'text-forest-dark border-accent-copper font-semibold'
                        : 'bg-forest-inset text-ink-muted border-forest-border hover:text-ink hover:border-accent-copper/65'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="menu-category-tab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-accent-copper rounded-md shadow-sm"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">
                      {cat === 'All' ? 'All Courses' : cat}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Menu display layout"
              className="inline-flex items-center p-1 bg-forest-inset border border-forest-border rounded-md shrink-0"
            >
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
                className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'text-ink-soft'
                    : 'text-ink-subtle hover:text-ink'
                }`}
              >
                {viewMode === 'grid' && (
                  <motion.span
                    layoutId="menu-view-mode"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    className="absolute inset-0 bg-accent-emerald rounded"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Grid
                </span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-pressed={viewMode === 'list'}
                className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'text-ink-soft'
                    : 'text-ink-subtle hover:text-ink'
                }`}
              >
                {viewMode === 'list' && (
                  <motion.span
                    layoutId="menu-view-mode"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    className="absolute inset-0 bg-accent-emerald rounded"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <List className="w-3.5 h-3.5" />
                  Tasting List
                </span>
              </button>
            </div>
          </div>

          {/* Dietary Profile Row */}
          <div className="pt-3 border-t border-forest-border/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-ink-subtle mr-1">
                Culinary Profile:
              </span>
              {(['All', ...DIETARY_PROFILES] as const).map((profile) => {
                const active = selectedDietary === profile;
                return (
                  <button
                    key={profile}
                    type="button"
                    onClick={() => setSelectedDietary(profile)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-accent-emerald text-ink-soft border-accent-emerald'
                        : 'bg-forest-tint text-ink-muted border-forest-border hover:text-ink hover:border-accent-copper/65'
                    }`}
                  >
                    {profile === 'All' ? 'All Profiles' : profile}
                  </button>
                );
              })}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-medium text-accent-mint hover:text-accent-rose transition-colors whitespace-nowrap cursor-pointer"
              >
                Reset All Filters
              </button>
            )}
          </div>
        </div>

        {/* Menu Grid, Tasting List, or Empty State */}
        {filteredItems.length > 0 ? (
          <AnimatePresence mode="wait">
            {viewMode === 'grid' ? (
              <motion.div
                key="grid"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
              >
                {filteredItems.map((item) => (
                  <MenuCard key={item.id} item={item} />
                ))}
              </motion.div>
            ) : (
              <motion.div
                key="list"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="mt-10 bg-forest border border-forest-border rounded-xl divide-y divide-forest-border"
              >
              {filteredItems.map((item) => {
                const inCart = cartItems.find((e) => e.item.id === item.id);
                const saved = isSaved(item.id);
                return (
                  <article
                    key={item.id}
                    className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5 hover:bg-forest transition-colors"
                  >
                    <div className="flex items-start gap-4 min-w-0 flex-1">
                      <Link
                        to={`/menu/${item.id}`}
                        className="w-24 h-20 rounded-md overflow-hidden bg-forest-inset border border-forest-border shrink-0"
                      >
                        <LuxuryImage
                          src={item.image}
                          alt={item.name}
                          fallbackTitle={item.name}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                          <span className="font-medium text-accent-rose">
                            {item.category}
                          </span>
                          {item.dietary && (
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
                              <span className="tabular-nums">
                                {item.prepTime}
                              </span>
                            </>
                          )}
                          {item.originNote && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{item.originNote}</span>
                            </>
                          )}
                        </div>
                        <h2 className="font-display text-xl font-medium text-ink">
                          <Link
                            to={`/menu/${item.id}`}
                            className="hover:text-accent-rose transition-colors"
                          >
                            {item.name}
                          </Link>
                        </h2>
                        <p className="text-sm text-ink-muted line-clamp-1">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <span className="text-lg font-semibold text-accent-rose tabular-nums mr-1">
                        {formatPrice(item.price)}
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleSaved(item.id)}
                        aria-label={
                          saved
                            ? `Remove ${item.name} from saved`
                            : `Save ${item.name}`
                        }
                        aria-pressed={saved}
                        className={`w-9 h-9 inline-flex items-center justify-center rounded-md border transition-colors cursor-pointer ${
                          saved
                            ? 'bg-red-950 border-accent-rose/70 text-accent-rose'
                            : 'bg-forest-inset border-forest-border text-ink-muted hover:border-accent-copper/70'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${saved ? 'fill-accent-rose' : ''}`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => openQuickView(item)}
                        aria-label={`Quick view ${item.name}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink border border-forest-border bg-forest-inset hover:bg-forest-tint rounded-md transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-accent-copper" />
                        Quick View
                      </button>

                      {item.availability ? (
                        inCart ? (
                          <div className="inline-flex items-center rounded-md border border-accent-copper/75 bg-forest-tint text-ink">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.id, inCart.quantity - 1)
                              }
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="w-8 h-8 inline-flex items-center justify-center text-accent-rose hover:bg-forest-tint cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-semibold tabular-nums">
                              {inCart.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => addToCart(item, 1)}
                              aria-label={`Increase quantity of ${item.name}`}
                              className="w-8 h-8 inline-flex items-center justify-center text-accent-rose hover:bg-forest-tint cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addToCart(item, 1)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border bg-accent-copper text-forest-dark border-accent-copper hover:bg-accent-copper-hover transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Add to Cart
                          </button>
                        )
                      ) : (
                        <span className="text-xs font-medium text-red-300 px-2">
                          Seasonal Pause
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
              </motion.div>
            )}
          </AnimatePresence>
        ) : (
          <div className="mt-12 bg-forest border border-forest-border rounded-lg p-12 text-center max-w-xl mx-auto">
            <h2 className="font-display text-2xl font-medium text-ink mb-2">
              No matching dishes found
            </h2>
            <p className="text-sm text-ink-muted mb-6">
              Try clearing your search terms, price range, or switching back to
              all culinary courses.
            </p>
            {hasActiveFilters && (
              <Button variant="primary" size="md" onClick={handleResetFilters}>
                Reset Filters
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

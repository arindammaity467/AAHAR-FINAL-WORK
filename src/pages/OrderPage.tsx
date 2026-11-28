import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  MapPin,
  Minus,
  Phone,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { LiveOrderTracker } from '../components/orders/LiveOrderTracker.tsx';
import {
  PREPARATION_STYLES,
  type DiningMode,
  type OrderRecord,
  type PaymentMethod,
  type PreparationStyle,
} from '../types/index.ts';
import { formatPrice } from '../utils/formatters.ts';
import {
  calculatePerGuestSplit,
  COMPLIMENTARY_BREAD_THRESHOLD,
  evaluatePrivilegeCode,
  formatOrderReceiptText,
  validateCheckoutInput,
  type CheckoutInput,
} from '../utils/orderHelpers.ts';
import { Card } from '../components/ui/Card.tsx';
import { Input, Select, Textarea } from '../components/ui/Input.tsx';
import { Button } from '../components/ui/Button.tsx';
import { LuxuryImage } from '../components/ui/LuxuryImage.tsx';

const TIP_OPTIONS = [0, 5, 10, 15] as const;

export function OrderPage() {
  const { user, isAuthenticated, isAdmin, isLoading: authLoading } = useAuth();
  const {
    cartItems,
    totals,
    privilegeCode,
    tipPercent,
    orders,
    setPrivilegeCode,
    setTipPercent,
    updateQuantity,
    updatePreparation,
    removeFromCart,
    placeOrder,
  } = useCart();

  const [form, setForm] = useState<CheckoutInput>({
    customerName: user?.name ?? '',
    phone: '',
    diningMode: 'delivery',
    locationDetail: '',
    paymentMethod: 'cod',
    notes: '',
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof CheckoutInput, string>>
  >({});
  const [promoDraft, setPromoDraft] = useState(privilegeCode);
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);
  const [splitGuests, setSplitGuests] = useState(1);
  const [lastPlacedId, setLastPlacedId] = useState<string | null>(null);
  const [dismissedTracker, setDismissedTracker] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);

  const activeOrder = orders.find((o) => o.status !== 'Delivered') ?? null;
  const confirmedOrder: OrderRecord | null = dismissedTracker
    ? null
    : lastPlacedId
      ? orders.find((o) => o.id === lastPlacedId) ?? null
      : activeOrder;

  const perGuestAmount = calculatePerGuestSplit(totals.total, splitGuests);
  const breadProgressPct = Math.min(
    100,
    Math.round((totals.subtotal / COMPLIMENTARY_BREAD_THRESHOLD) * 100),
  );

  const handleApplyPromo = () => {
    const trimmed = promoDraft.trim().toUpperCase();
    if (!trimmed) {
      setPrivilegeCode('');
      setPromoFeedback(null);
      return;
    }
    const check = evaluatePrivilegeCode(trimmed, totals.subtotal);
    if (!check.valid) {
      setPromoFeedback(check.error ?? 'Unable to apply code.');
      return;
    }
    setPrivilegeCode(check.normalizedCode);
    setPromoDraft(check.normalizedCode);
    setPromoFeedback(null);
  };

  const handleRemovePromo = () => {
    setPrivilegeCode('');
    setPromoDraft('');
    setPromoFeedback(null);
  };

  const handleCopyRef = async (orderNumber: string) => {
    try {
      await navigator.clipboard.writeText(`Order #${orderNumber}`);
    } catch {
      // Fallback ignored in restricted frames
    }
    setCopiedRef(true);
    window.setTimeout(() => setCopiedRef(false), 1800);
  };

  const handleDownloadReceipt = (order: OrderRecord) => {
    const text = formatOrderReceiptText(order);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `AAHAR-Receipt-${order.orderNumber}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (cartItems.length === 0 || submittingOrder) return;
    const validationErrors = validateCheckoutInput(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    setOrderError(null);
    setSubmittingOrder(true);
    try {
      const placed = await placeOrder(form, splitGuests);
      setLastPlacedId(placed.id);
      setCopiedRef(false);
      setPromoDraft('');
      setPromoFeedback(null);
      setSplitGuests(1);
      setForm({
        customerName: user?.name ?? '',
        phone: '',
        diningMode: 'delivery',
        locationDetail: '',
        paymentMethod: 'cod',
        notes: '',
      });
    } catch (error) {
      setOrderError(
        error instanceof Error
          ? error.message
          : 'Unable to place your order. Please try again.',
      );
    } finally {
      setSubmittingOrder(false);
    }
  };

  // Ordering requires a signed-in guest account. Administrators manage the
  // kitchen from the Admin Console and do not place guest orders themselves.
  if (authLoading) {
    return (
      <div className="py-20 bg-forest-dark text-center text-sm text-ink-muted">
        Checking your session...
      </div>
    );
  }
  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: '/order', message: 'Please sign in or create a free account to place an order.' }}
      />
    );
  }
  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="py-12 lg:py-16 bg-forest-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-forest-border">
          <div>
            <p className="text-xs font-medium tracking-wide text-accent-copper mb-2">
              East Kolkata Kitchen · Delivery, Takeaway &amp; Table Pre-Order
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-[-0.015em] text-ink text-balance">
              Your Order &amp; Checkout
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/about#contact"
              className="text-sm font-medium text-accent-rose hover:text-ink transition-colors whitespace-nowrap"
            >
              Reserve a Table
            </Link>
            <Link
              to="/menu"
              className="text-sm font-medium text-accent-rose hover:text-ink transition-colors whitespace-nowrap"
            >
              Add More Dishes
            </Link>
          </div>
        </div>

        {/* Confirmed Order Receipt */}
        <AnimatePresence>
          {confirmedOrder && (
            <motion.div
              key={confirmedOrder.id}
              initial={{ opacity: 0, y: 14, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            >
              <Card className="p-6 sm:p-8 bg-forest border-accent-copper/55 shadow-xl shadow-black/25">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-forest-border">
              <div className="flex items-start gap-3.5">
                <CheckCircle2 className="w-7 h-7 text-accent-copper shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-accent-mint tabular-nums">
                    Order #{confirmedOrder.orderNumber} · {confirmedOrder.status}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink mt-1">
                    Thank you, {confirmedOrder.customerName}
                  </h2>
                </div>
              </div>
              <div className="text-left md:text-right">
                <p className="text-xs text-ink-subtle">Total Payable</p>
                <p className="text-2xl font-semibold text-accent-rose tabular-nums">
                  {formatPrice(confirmedOrder.total)}
                </p>
              </div>
            </div>

            {/* Live Real-Time 6-Stage Order Progress Tracker */}
            <div className="py-4">
              {/* Customers track progress only; advancing kitchen stages is
                  an Admin Console action (see server-side requireAdmin). */}
              <LiveOrderTracker order={confirmedOrder} />
            </div>

            <div className="py-5 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
              <div>
                <p className="text-xs font-medium text-ink-subtle mb-1">
                  Service Mode
                </p>
                <p className="font-medium text-ink capitalize">
                  {confirmedOrder.diningMode === 'delivery'
                    ? 'Kolkata Local Delivery'
                    : confirmedOrder.diningMode === 'pickup'
                      ? 'Takeaway Pickup'
                      : 'Dine-In Table Pre-Order'}
                </p>
                <p className="text-xs text-ink-muted mt-1">
                  {confirmedOrder.locationDetail}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-ink-subtle mb-1">
                  Guest Contact
                </p>
                <p className="font-medium text-ink tabular-nums">
                  {confirmedOrder.phone}
                </p>
                <p className="text-xs text-ink-muted mt-1">
                  Kitchen desk: +91 9002856984
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-ink-subtle mb-1">
                  Dishes Ordered
                </p>
                <ul className="space-y-1 text-xs text-ink">
                  {confirmedOrder.items.map((it) => (
                    <li
                      key={it.id}
                      className="flex items-center justify-between gap-2 tabular-nums"
                    >
                      <span className="truncate">
                        {it.quantity}× {it.name}
                      </span>
                      <span className="text-accent-rose">
                        {formatPrice(it.price * it.quantity)}
                      </span>
                    </li>
                  ))}
                  {confirmedOrder.complimentaryBread && (
                    <li className="flex items-center justify-between gap-2 text-accent-mint">
                      <span className="truncate">
                        1× Artisanal Sourdough &amp; Truffle Butter
                      </span>
                      <span>Included</span>
                    </li>
                  )}
                </ul>
              </div>
            </div>

            <div className="pt-4 border-t border-forest-border flex flex-wrap items-center gap-3">
              <Link to="/menu">
                <Button variant="primary" size="md">
                  Browse More Dishes
                </Button>
              </Link>
              <Button
                variant="gold"
                size="md"
                onClick={() => handleCopyRef(confirmedOrder.orderNumber)}
              >
                {copiedRef ? (
                  <>
                    <Check className="w-4 h-4" />
                    Reference Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy Order Reference
                  </>
                )}
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={() => handleDownloadReceipt(confirmedOrder)}
              >
                <Download className="w-4 h-4" />
                Download Tax Receipt
              </Button>
              <Button
                variant="ghost"
                size="md"
                onClick={() => {
                  setLastPlacedId(null);
                  setDismissedTracker(true);
                }}
              >
                Dismiss Tracker
              </Button>
            </div>
          </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active Cart + Checkout Grid */}
        {cartItems.length === 0 ? (
          !confirmedOrder ? (
            <Card className="p-10 sm:p-14 text-center max-w-2xl mx-auto space-y-4">
              <div className="w-12 h-12 rounded-full bg-forest-inset border border-forest-border flex items-center justify-center text-accent-copper mx-auto">
                <ShoppingBag className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink">
                Your Order Bag is Currently Empty
              </h2>
              <p className="text-sm text-ink-muted max-w-md mx-auto leading-relaxed">
                Select dishes from our four seasonal courses to build a Kolkata
                delivery, takeaway pickup, or pre-ordered dining table
                experience.
              </p>
              <div className="pt-2">
                <Link to="/menu">
                  <Button variant="primary" size="md">
                    Explore Seasonal Menu
                  </Button>
                </Link>
              </div>
            </Card>
          ) : null
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Checkout Details Form */}
            <div className="lg:col-span-7">
              <Card className="p-6 sm:p-8">
                <form onSubmit={handleSubmit} noValidate className="space-y-6">
                  <div>
                    <h2 className="font-display text-2xl font-medium text-ink">
                      Guest &amp; Service Details
                    </h2>
                    <p className="text-xs text-ink-subtle mt-1">
                      Prepared fresh from 307, R.R. Plot Housing Society, Sector
                      H, East Kolkata Township.
                    </p>
                  </div>

                  {/* Dining Mode Selector */}
                  <div>
                    <span className="block text-xs font-medium text-ink-soft mb-2">
                      Select Service Type
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {(
                        [
                          { id: 'delivery', label: 'Kolkata Delivery' },
                          { id: 'pickup', label: 'Takeaway Pickup' },
                          { id: 'dine-in', label: 'Dine-In Pre-Order' },
                        ] as const
                      ).map((mode) => {
                        const active = form.diningMode === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                diningMode: mode.id as DiningMode,
                                locationDetail: '',
                              }))
                            }
                            className={`px-3.5 py-2.5 text-xs font-medium rounded-md border transition-all duration-150 whitespace-nowrap cursor-pointer ${
                              active
                                ? 'bg-accent-copper text-forest-dark border-accent-copper font-semibold'
                                : 'bg-forest-inset text-ink-soft border-forest-border hover:border-accent-copper/70'
                            }`}
                          >
                            {mode.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      id="order-name"
                      label="Guest Full Name"
                      placeholder="Arindam Maity"
                      value={form.customerName}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          customerName: e.target.value,
                        }))
                      }
                      error={errors.customerName}
                    />
                    <Input
                      id="order-phone"
                      label="Mobile Number"
                      type="tel"
                      placeholder="+91 9002856984"
                      value={form.phone}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      error={errors.phone}
                    />
                  </div>

                  {form.diningMode === 'delivery' && (
                    <Textarea
                      id="order-location"
                      label="Kolkata Delivery Address"
                      rows={2}
                      placeholder="Flat / House No., Street, Sector, Landmark, Kolkata PIN..."
                      value={form.locationDetail}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          locationDetail: e.target.value,
                        }))
                      }
                      error={errors.locationDetail}
                    />
                  )}

                  {form.diningMode === 'dine-in' && (
                    <div className="space-y-2">
                      <Input
                        id="order-location"
                        label="Preferred Seating Time & Party Size"
                        placeholder="e.g. Tonight 8:00 PM · 4 Guests"
                        value={form.locationDetail}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            locationDetail: e.target.value,
                          }))
                        }
                        error={errors.locationDetail}
                      />
                      <p className="text-xs text-ink-subtle">
                        Want to lock a specific seating zone?{' '}
                        <Link
                          to="/about#contact"
                          className="text-accent-rose hover:text-ink underline-offset-4 hover:underline"
                        >
                          Reserve your table pass first
                        </Link>
                        .
                      </p>
                    </div>
                  )}

                  {form.diningMode === 'pickup' && (
                    <div className="p-4 rounded-md bg-forest-inset border border-forest-border text-xs text-ink-muted flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-accent-copper shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-ink">
                          Pickup Desk — East Kolkata Township
                        </p>
                        <p className="mt-0.5">
                          307, R.R. Plot Housing Society, Sector H, East Kolkata
                          Township, Kolkata, West Bengal 700107, India
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Kitchen Hospitality Appreciation Selector */}
                  <div>
                    <span className="block text-xs font-medium text-ink-soft mb-2">
                      Kitchen &amp; Brigade Appreciation (Optional)
                    </span>
                    <div className="grid grid-cols-4 gap-2">
                      {TIP_OPTIONS.map((pct) => {
                        const active = tipPercent === pct;
                        return (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setTipPercent(pct)}
                            aria-pressed={active}
                            className={`py-2 px-3 text-xs font-medium rounded-md border transition-colors tabular-nums cursor-pointer ${
                              active
                                ? 'bg-accent-emerald text-ink-soft border-accent-emerald'
                                : 'bg-forest-inset text-ink-muted border-forest-border hover:border-accent-copper/70'
                            }`}
                          >
                            {pct === 0 ? 'None' : `${pct}%`}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Select
                    id="order-payment"
                    label="Payment Preference"
                    value={form.paymentMethod}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        paymentMethod: e.target.value as PaymentMethod,
                      }))
                    }
                  >
                    <option value="cod">
                      Cash or UPI on Delivery / Pickup
                    </option>
                    <option value="upi">Instant UPI Confirmation</option>
                    <option value="card-at-venue">
                      Card Terminal at Table / Doorstep
                    </option>
                  </Select>

                  <Textarea
                    id="order-notes"
                    label="Kitchen & Dietary Notes (Optional)"
                    rows={2}
                    placeholder="Allergies, spice preferences, or celebration notes..."
                    value={form.notes}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, notes: e.target.value }))
                    }
                  />

                  {orderError && (
                    <div
                      role="alert"
                      className="px-4 py-3 rounded-md bg-red-950 border border-red-400/45 text-xs text-red-300"
                    >
                      {orderError}
                    </div>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={submittingOrder}
                    className="w-full"
                  >
                    {submittingOrder
                      ? 'Submitting Order...'
                      : `Place Order · ${formatPrice(totals.total)}`}
                  </Button>
                </form>
              </Card>
            </div>

            {/* Right: Itemized Order Bag Summary + Privilege Code + Split Calculator */}
            <div className="lg:col-span-5 space-y-6">
              <Card className="p-6 sm:p-7 space-y-5">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-forest-border">
                  <h2 className="font-display text-2xl font-medium text-ink">
                    Order Summary
                  </h2>
                  <span className="text-xs text-ink-subtle tabular-nums">
                    {totals.itemCount}{' '}
                    {totals.itemCount === 1 ? 'Dish' : 'Dishes'}
                  </span>
                </div>

                {/* Complimentary Bread Milestone */}
                <div className="p-3.5 rounded-md bg-forest-soft/75 border border-accent-emerald/50 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    {totals.complimentaryBreadUnlocked ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-accent-mint">
                        <Check className="w-3.5 h-3.5" />
                        Complimentary Sourdough &amp; Truffle Butter unlocked
                      </span>
                    ) : (
                      <span className="text-ink-muted">
                        Add{' '}
                        <span className="font-semibold text-accent-rose tabular-nums">
                          {formatPrice(totals.amountToComplimentaryBread)}
                        </span>{' '}
                        more for complimentary truffle sourdough
                      </span>
                    )}
                    <span className="text-ink-subtle tabular-nums">
                      {breadProgressPct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-forest-dark overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-accent-emerald to-accent-copper"
                      initial={false}
                      animate={{ width: `${breadProgressPct}%` }}
                      transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                    />
                  </div>
                </div>

                <ul className="divide-y divide-forest-border">
                  {cartItems.map(({ item, quantity, preparation }) => (
                    <li key={item.id} className="py-4 flex gap-3.5">
                      <div className="w-16 h-14 rounded overflow-hidden bg-forest-inset shrink-0 border border-forest-border">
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
                            className="font-display text-base font-medium text-ink hover:text-accent-rose truncate"
                          >
                            {item.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="text-ink-subtle hover:text-red-300 p-0.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="mt-1.5">
                          <label
                            htmlFor={`prep-${item.id}`}
                            className="sr-only"
                          >
                            Preparation for {item.name}
                          </label>
                          <select
                            id={`prep-${item.id}`}
                            value={preparation ?? "Chef's Standard"}
                            onChange={(e) =>
                              updatePreparation(
                                item.id,
                                e.target.value as PreparationStyle,
                              )
                            }
                            className="text-xs bg-forest-inset border border-forest-border rounded px-2 py-1 text-ink-muted focus:outline-none focus:border-accent-copper cursor-pointer"
                          >
                            {PREPARATION_STYLES.map((style) => (
                              <option key={style} value={style}>
                                {style}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center border border-forest-border rounded bg-forest-inset">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.id, quantity - 1)
                              }
                              aria-label={`Decrease ${item.name}`}
                              className="w-7 h-7 inline-flex items-center justify-center text-accent-rose hover:bg-forest-tint cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-medium text-ink tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.id, quantity + 1)
                              }
                              aria-label={`Increase ${item.name}`}
                              className="w-7 h-7 inline-flex items-center justify-center text-accent-rose hover:bg-forest-tint cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="text-sm font-semibold text-accent-rose tabular-nums">
                            {formatPrice(item.price * quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Guest Privilege Code */}
                <div className="pt-4 border-t border-forest-border space-y-2">
                  <label
                    htmlFor="privilege-code-input"
                    className="block text-xs font-medium text-ink-soft"
                  >
                    Guest Invitation Code (Optional)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="privilege-code-input"
                      type="text"
                      value={promoDraft}
                      onChange={(e) =>
                        setPromoDraft(e.target.value.toUpperCase())
                      }
                      placeholder="Try EASTKOLKATA10 or CELLAR500"
                      className="flex-1 px-3 py-2 text-xs uppercase tracking-wide bg-forest-inset border border-forest-border rounded-md text-ink placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-subtle focus:outline-none focus:border-accent-copper"
                    />
                    {totals.appliedCode ? (
                      <button
                        type="button"
                        onClick={handleRemovePromo}
                        className="px-3 py-2 text-xs font-medium rounded-md border border-forest-border bg-forest-inset text-red-300 hover:bg-forest-tint whitespace-nowrap cursor-pointer"
                      >
                        Remove
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="px-3.5 py-2 text-xs font-semibold rounded-md border border-accent-copper bg-accent-copper text-forest-dark hover:bg-accent-copper-hover whitespace-nowrap cursor-pointer"
                      >
                        Apply
                      </button>
                    )}
                  </div>
                  {promoFeedback && (
                    <p className="text-xs text-red-300">{promoFeedback}</p>
                  )}
                  {totals.appliedCode && (
                    <p className="text-xs text-accent-mint">
                      Applied: {totals.appliedCodeLabel} (-
                      {formatPrice(totals.discountAmount)})
                    </p>
                  )}
                </div>

                {/* Financial Totals */}
                <div className="pt-4 border-t border-forest-border space-y-2 text-sm">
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
                  {totals.tipAmount > 0 && (
                    <div className="flex items-center justify-between text-ink-muted">
                      <span>Kitchen Appreciation ({tipPercent}%)</span>
                      <span className="tabular-nums">
                        {formatPrice(totals.tipAmount)}
                      </span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-forest-border flex items-center justify-between text-lg font-semibold text-ink">
                    <span>Total Payable</span>
                    <span className="tabular-nums text-accent-rose">
                      {formatPrice(totals.total)}
                    </span>
                  </div>
                </div>

                {/* Table Bill Split Calculator */}
                <div className="pt-4 border-t border-forest-border flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-ink-muted">
                    <Users className="w-4 h-4 text-accent-copper shrink-0" />
                    <div>
                      <p className="font-medium text-ink">
                        Split Among Table
                      </p>
                      <p className="text-ink-subtle tabular-nums">
                        {formatPrice(perGuestAmount)} / guest
                      </p>
                    </div>
                  </div>
                  <div className="inline-flex items-center border border-forest-border rounded-md bg-forest-inset">
                    <button
                      type="button"
                      onClick={() =>
                        setSplitGuests((g) => Math.max(1, g - 1))
                      }
                      aria-label="Decrease guest split count"
                      className="w-7 h-7 inline-flex items-center justify-center text-accent-rose hover:bg-forest-tint cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-2.5 text-xs font-semibold text-ink tabular-nums">
                      {splitGuests}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSplitGuests((g) => Math.min(12, g + 1))
                      }
                      aria-label="Increase guest split count"
                      className="w-7 h-7 inline-flex items-center justify-center text-accent-rose hover:bg-forest-tint cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </Card>

              <Card className="p-5 flex items-center justify-between gap-4 text-xs text-ink-muted">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-accent-copper shrink-0" />
                  <span>Estimated preparation: 30 – 45 mins</span>
                </div>
                <a
                  href="tel:+919002856984"
                  className="inline-flex items-center gap-1.5 font-medium text-accent-rose hover:text-ink whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5" />
                  9002856984
                </a>
              </Card>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

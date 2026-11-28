import { useCallback, useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Activity,
  Calendar,
  ChefHat,
  ClipboardList,
  Edit3,
  IndianRupee,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldCheck,
  Star,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { apiRequest } from '../utils/apiClient.ts';
import { formatDate, formatPrice } from '../utils/formatters.ts';
import {
  MENU_CATEGORIES,
  ORDER_TRACKER_STAGES,
  type ActivityLog,
  type AdminOverviewMetrics,
  type GuestReview,
  type MenuCategory,
  type MenuItem,
  type OrderKitchenStage,
  type OrderRecord,
  type OrderStage,
  type PrivateInquiryRecord,
  type ReservationRecord,
} from '../types/index.ts';
import {
  getNextKitchenStage,
  normalizeOrderStage,
} from '../utils/orderHelpers.ts';
import {
  subscribeToOrderCreated,
  subscribeToOrderStatus,
} from '../utils/socket.ts';
import { Card } from '../components/ui/Card.tsx';
import { Button } from '../components/ui/Button.tsx';
import { LuxuryImage } from '../components/ui/LuxuryImage.tsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx';
import { DishEditorModal } from '../components/admin/DishEditorModal.tsx';

type AdminTab = 'menu' | 'orders' | 'reservations' | 'reviews';

const statCardVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0 },
};

const statGridVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

interface AdminOverviewResponse {
  metrics: AdminOverviewMetrics;
  activityLogs: ActivityLog[];
  orders: OrderRecord[];
  reservations: ReservationRecord[];
  inquiries: PrivateInquiryRecord[];
  reviews: GuestReview[];
  menu: MenuItem[];
}

export function AdminDashboardPage() {
  const { user, token, isAuthenticated, isAdmin, isLoading, logout } = useAuth();
  const { refreshMenu } = useCart();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AdminTab>('menu');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<'All' | MenuCategory>('All');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | string>('All');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'dish' | 'reservation' | 'review';
    id: string;
    label: string;
  } | null>(null);

  const loadOverview = useCallback(async () => {
    if (!token) return;
    setLoadingData(true);
    try {
      const data = await apiRequest<AdminOverviewResponse>('/api/admin/overview', {
        token,
      });
      setOverview(data);
    } catch {
      // Handle gracefully
    } finally {
      setLoadingData(false);
    }
  }, [token]);

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      void loadOverview();
    }
  }, [isAuthenticated, isAdmin, loadOverview]);

  // Real-time live order updates via Socket.IO
  useEffect(() => {
    const refreshOrders = () => void loadOverview();
    const unsubStatus = subscribeToOrderStatus(refreshOrders);
    const unsubCreated = subscribeToOrderCreated(refreshOrders);

    return () => {
      unsubStatus();
      unsubCreated();
    };
  }, [loadOverview]);

  if (isLoading) {
    return (
      <div className="py-20 bg-forest-dark text-center text-sm text-ink-muted">
        Verifying Executive Staff session...
      </div>
    );
  }

  if (!isAuthenticated || !isAdmin || !token) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleToggleAvailability = async (item: MenuItem) => {
    try {
      await apiRequest(`/api/menu/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ availability: !item.availability }),
      });
      await Promise.all([loadOverview(), refreshMenu()]);
    } catch {
      // Ignore
    }
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    targetStatus?: OrderKitchenStage,
  ) => {
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify(targetStatus ? { status: targetStatus } : {}),
        token,
      });
      await loadOverview();
    } catch {
      // Ignore
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    try {
      if (confirmDelete.type === 'dish') {
        await apiRequest(`/api/menu/${encodeURIComponent(confirmDelete.id)}`, {
          method: 'DELETE',
          token,
        });
        await refreshMenu();
      } else if (confirmDelete.type === 'reservation') {
        await apiRequest(
          `/api/reservations/${encodeURIComponent(confirmDelete.id)}`,
          {
            method: 'DELETE',
            token,
          },
        );
      } else if (confirmDelete.type === 'review') {
        await apiRequest(`/api/reviews/${encodeURIComponent(confirmDelete.id)}`, {
          method: 'DELETE',
          token,
        });
      }
      await loadOverview();
    } finally {
      setConfirmDelete(null);
    }
  };

  const visibleMenu = (overview?.menu ?? []).filter(
    (item) => categoryFilter === 'All' || item.category === categoryFilter,
  );

  return (
    <div className="py-10 lg:py-14 bg-forest-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Executive Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-forest-border">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-medium text-accent-copper mb-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>Executive Operations Console · East Kolkata Township</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-ink">
              Culinary &amp; Hospitality Management
            </h1>
            <p className="text-xs text-ink-subtle mt-1">
              Signed in as {user?.name} ({user?.email})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void loadOverview()}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Live Data
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                logout();
                navigate('/', { replace: true });
              }}
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </Button>
          </div>
        </div>

        {/* KPI Overview Grid */}
        {overview && (
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            variants={statGridVariants}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            <motion.div variants={statCardVariants}>
              <Card className="p-5 space-y-2 border-accent-copper/30 shadow-md shadow-black/10">
                <div className="flex items-center justify-between text-xs text-ink-muted">
                  <span>Gross Order Volume</span>
                  <IndianRupee className="w-4 h-4 text-accent-copper" />
                </div>
                <p className="font-display text-3xl font-medium text-accent-rose tabular-nums">
                  {formatPrice(overview.metrics.totalRevenue)}
                </p>
                <p className="text-xs text-ink-subtle tabular-nums">
                  Across {overview.metrics.totalOrders} evening orders
                </p>
              </Card>
            </motion.div>

            <motion.div variants={statCardVariants}>
              <Card className="p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-ink-muted">
                  <span>Active Kitchen Tickets</span>
                  <ClipboardList className="w-4 h-4 text-accent-mint" />
                </div>
                <p className="font-display text-3xl font-medium text-ink tabular-nums">
                  {overview.metrics.activeOrders}
                </p>
                <p className="text-xs text-accent-mint tabular-nums">
                  {overview.metrics.totalOrders - overview.metrics.activeOrders}{' '}
                  dispatched
                </p>
              </Card>
            </motion.div>

            <motion.div variants={statCardVariants}>
              <Card className="p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-ink-muted">
                  <span>Evening Menu Repertoire</span>
                  <UtensilsCrossed className="w-4 h-4 text-accent-copper" />
                </div>
                <p className="font-display text-3xl font-medium text-ink tabular-nums">
                  {overview.metrics.availableDishes} /{' '}
                  {overview.metrics.totalDishes}
                </p>
                <p className="text-xs text-ink-subtle">
                  Available tonight across 4 courses
                </p>
              </Card>
            </motion.div>

            <motion.div variants={statCardVariants}>
              <Card className="p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-ink-muted">
                  <span>Table Reservations</span>
                  <Calendar className="w-4 h-4 text-accent-mint" />
                </div>
                <p className="font-display text-3xl font-medium text-ink tabular-nums">
                  {overview.metrics.reservedSeats} Guests
                </p>
                <p className="text-xs text-ink-subtle tabular-nums">
                  {overview.metrics.totalReservations} confirmed ·{' '}
                  {overview.metrics.totalInquiries} inquiries
                </p>
              </Card>
            </motion.div>
          </motion.div>
        )}

        {/* Operational Console Tabs */}
        <div
          role="tablist"
          aria-label="Admin console sections"
          className="inline-flex flex-wrap gap-1 rounded-xl border border-forest-border bg-forest-inset p-1.5"
        >
          {(
            [
              { id: 'menu', label: 'Menu & Photo Studio', icon: ChefHat },
              {
                id: 'orders',
                label: `Live Order Dispatch (${overview?.orders.length ?? 0})`,
                icon: ClipboardList,
              },
              {
                id: 'reservations',
                label: `Reservations & Inquiries (${(overview?.reservations.length ?? 0) + (overview?.inquiries.length ?? 0)})`,
                icon: Calendar,
              },
              {
                id: 'reviews',
                label: 'Reviews & Audit Trail',
                icon: Activity,
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-forest-dark font-semibold'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="admin-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-accent-copper shadow-md shadow-accent-copper/30"
                    aria-hidden="true"
                  />
                )}
                <Icon className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {loadingData && !overview ? (
          <Card className="p-10 text-center text-sm text-ink-muted">
            Loading operational records...
          </Card>
        ) : overview ? (
          <>
            {/* Tab 1: Menu & Photo Studio */}
            {activeTab === 'menu' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {(['All', ...MENU_CATEGORIES] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                          categoryFilter === cat
                            ? 'bg-accent-emerald text-ink-soft border-accent-mint'
                            : 'bg-forest text-ink-muted border-forest-border hover:border-accent-copper/60'
                        }`}
                      >
                        {cat === 'All'
                          ? `All Dishes (${overview.menu.length})`
                          : cat}
                      </button>
                    ))}
                  </div>

                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => {
                      setEditingItem(null);
                      setEditorOpen(true);
                    }}
                  >
                    <Plus className="w-4 h-4" />
                    Add New Dish
                  </Button>
                </div>

                <Card className="divide-y divide-forest-border overflow-hidden rounded-xl shadow-lg shadow-black/10">
                  {visibleMenu.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors hover:bg-forest-tint"
                    >
                      <div className="flex items-start gap-4 min-w-0 flex-1">
                        <div className="w-20 h-16 rounded-lg overflow-hidden bg-forest-inset border border-forest-border shrink-0">
                          <LuxuryImage
                            src={item.image}
                            alt={item.name}
                            fallbackTitle={item.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-medium text-accent-rose">
                              {item.category}
                            </span>
                            <span className="text-ink-subtle">·</span>
                            <span className="text-ink-subtle tabular-nums">
                              {item.prepTime ?? '20 mins'}
                            </span>
                            {item.featured && (
                              <>
                                <span className="text-ink-subtle">·</span>
                                <span className="text-accent-mint font-medium">
                                  Signature
                                </span>
                              </>
                            )}
                          </div>
                          <h2 className="font-display text-lg font-medium text-ink truncate">
                            {item.name}
                          </h2>
                          <p className="text-xs text-ink-muted line-clamp-1">
                            {item.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <span className="text-base font-semibold text-accent-rose tabular-nums mr-2">
                          {formatPrice(item.price)}
                        </span>

                        <button
                          type="button"
                          onClick={() => void handleToggleAvailability(item)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                            item.availability
                              ? 'bg-forest-soft text-accent-mint border-accent-mint/60'
                              : 'bg-red-950/30 text-red-300 border-red-400/40'
                          }`}
                        >
                          {item.availability ? 'Available' : 'Seasonal Pause'}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(item);
                            setEditorOpen(true);
                          }}
                          aria-label={`Edit ${item.name}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-forest-border bg-forest-inset text-ink hover:border-accent-copper cursor-pointer transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-accent-copper" />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              type: 'dish',
                              id: item.id,
                              label: item.name,
                            })
                          }
                          aria-label={`Delete ${item.name}`}
                          className="p-2 rounded-lg border border-forest-border bg-forest-inset text-ink-subtle hover:text-red-300 hover:border-red-400/50 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </Card>
              </div>
            )}

            {/* Tab 2: Live Order Dispatch */}
            {activeTab === 'orders' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    ['All', ...ORDER_TRACKER_STAGES] as const
                  ).map((status) => {
                    const count =
                      status === 'All'
                        ? overview.orders.length
                        : overview.orders.filter((o) => o.status === status).length;
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setOrderStatusFilter(status)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                          orderStatusFilter === status
                            ? 'bg-accent-emerald text-ink-soft border-accent-mint'
                            : 'bg-forest text-ink-muted border-forest-border hover:border-accent-copper/60'
                        }`}
                      >
                        {status} ({count})
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {overview.orders.filter(
                    (ord) =>
                      orderStatusFilter === 'All' || ord.status === orderStatusFilter,
                  ).length === 0 ? (
                    <Card className="p-10 text-center text-sm text-ink-muted md:col-span-2">
                      No orders currently in &ldquo;{orderStatusFilter}&rdquo; status.
                    </Card>
                  ) : (
                    overview.orders
                      .filter(
                        (ord) =>
                          orderStatusFilter === 'All' ||
                          ord.status === orderStatusFilter,
                      )
                      .map((ord) => {
                        const currentStage = normalizeOrderStage(ord.status);
                        const stageIdx = ORDER_TRACKER_STAGES.indexOf(currentStage);
                        const nextStage = getNextKitchenStage(ord.status);
                        const isDelivered = currentStage === 'Delivered';
                        const timestamps = ord.stageTimestamps || {};

                        return (
                          <Card key={ord.id} className="p-6 space-y-4 bg-forest-inset border-forest-border shadow-lg shadow-black/10 transition-colors hover:border-accent-copper/40">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-forest-soft text-accent-mint border border-accent-mint/30">
                                    <span className="w-1.5 h-1.5 rounded-full bg-accent-mint animate-pulse" />
                                    {ord.status}
                                  </span>
                                  <span className="text-[11px] text-ink-subtle tabular-nums">
                                    Step {stageIdx + 1} of 6
                                  </span>
                                </div>
                                <h2 className="font-display text-xl font-medium text-ink mt-1.5">
                                  {ord.customerName}
                                </h2>
                                <p className="text-xs text-ink-subtle tabular-nums mt-0.5">
                                  #{ord.orderNumber} · {ord.phone} ·{' '}
                                  {ord.diningMode === 'delivery'
                                    ? 'Kolkata Delivery'
                                    : ord.diningMode === 'pickup'
                                      ? 'Takeaway Pickup'
                                      : 'Dine-In Table Service'}
                                </p>
                              </div>
                              <span className="text-lg font-semibold text-accent-rose tabular-nums">
                                {formatPrice(ord.total)}
                              </span>
                            </div>

                            {ord.locationDetail && (
                              <p className="text-xs text-ink-muted bg-forest-inset border border-forest-border rounded-lg px-3 py-2">
                                {ord.locationDetail}
                              </p>
                            )}

                            {/* Recorded Stage Timestamps (Saved in MongoDB) */}
                            <div className="p-3 rounded-lg bg-forest-inset border border-forest-border space-y-1.5 text-[11px]">
                              <p className="font-medium text-accent-mint flex items-center justify-between">
                                <span>MongoDB Live Timestamps:</span>
                                <span className="text-ink-subtle font-normal">Real-Time Sync</span>
                              </p>
                              <div className="flex flex-wrap gap-2 text-ink-muted">
                                {ORDER_TRACKER_STAGES.map((st) => {
                                  const t = timestamps[st];
                                  if (!t) return null;
                                  let timeFormatted = '';
                                  try {
                                    timeFormatted = new Intl.DateTimeFormat('en-IN', {
                                      hour: 'numeric',
                                      minute: '2-digit',
                                      hour12: true,
                                    }).format(new Date(t));
                                  } catch {
                                    timeFormatted = '';
                                  }
                                  return (
                                    <span
                                      key={st}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-forest-tint border border-forest-border text-[10px]"
                                    >
                                      <span className="text-accent-mint">✓</span>
                                      <span className="text-ink">{st}:</span>
                                      <span className="text-accent-rose">{timeFormatted}</span>
                                    </span>
                                  );
                                })}
                              </div>
                            </div>

                            <ul className="pt-2 border-t border-forest-border space-y-1 text-xs text-ink">
                              {ord.items.map((it, idx) => (
                                <li
                                  key={`${it.id}-${idx}`}
                                  className="flex items-center justify-between gap-2 tabular-nums"
                                >
                                  <span>
                                    {it.quantity}× {it.name}
                                    {it.preparation &&
                                    it.preparation !== "Chef's Standard"
                                      ? ` (${it.preparation})`
                                      : ''}
                                  </span>
                                  <span className="text-accent-rose">
                                    {formatPrice(it.price * it.quantity)}
                                  </span>
                                </li>
                              ))}
                            </ul>

                            {/* Admin Stage Controls */}
                            <div className="pt-3 border-t border-forest-border space-y-2">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <label
                                    htmlFor={`stage-select-${ord.id}`}
                                    className="text-xs text-ink-subtle whitespace-nowrap"
                                  >
                                    Set Stage:
                                  </label>
                                  <select
                                    id={`stage-select-${ord.id}`}
                                    value={ord.status}
                                    onChange={(e) =>
                                      void handleUpdateOrderStatus(
                                        ord.id,
                                        e.target.value as OrderKitchenStage,
                                      )
                                    }
                                    className="px-2.5 py-1.5 rounded-lg border border-forest-border bg-forest-inset text-xs font-medium text-accent-rose hover:border-accent-copper transition-colors cursor-pointer"
                                  >
                                    {ORDER_TRACKER_STAGES.map((st) => (
                                      <option
                                        key={st}
                                        value={st}
                                        className="bg-forest-inset text-ink"
                                      >
                                        {st}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                {!isDelivered ? (
                                  <Button
                                    variant="gold"
                                    size="sm"
                                    onClick={() =>
                                      void handleUpdateOrderStatus(
                                        ord.id,
                                        nextStage as OrderKitchenStage,
                                      )
                                    }
                                    className="text-xs font-semibold whitespace-nowrap"
                                  >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                    Advance to &ldquo;{nextStage}&rdquo;
                                  </Button>
                                ) : (
                                  <span className="text-xs font-medium text-accent-mint px-2.5 py-1 rounded bg-forest-soft border border-accent-mint/50">
                                    ✓ Order Delivered
                                  </span>
                                )}
                              </div>
                            </div>
                          </Card>
                        );
                      })
                  )}
                </div>
              </div>
            )}

            {/* Tab 3: Reservations & Inquiries */}
            {activeTab === 'reservations' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 space-y-4">
                  <h2 className="font-display text-2xl font-medium text-ink">
                    Confirmed Table Passes ({overview.reservations.length})
                  </h2>
                  {overview.reservations.length === 0 ? (
                    <Card className="p-8 text-center text-sm text-ink-muted">
                      No reservations currently logged.
                    </Card>
                  ) : (
                    overview.reservations.map((res) => (
                      <Card key={res.id} className="p-5 flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <p className="text-xs font-medium text-accent-copper tabular-nums">
                            {res.reservationCode} · {res.zoneName}
                          </p>
                          <h3 className="font-display text-lg font-medium text-ink">
                            {res.guestName} ({res.partySize} Guests)
                          </h3>
                          <p className="text-xs text-ink-muted tabular-nums">
                            {res.dateLabel} at {res.timeSlot} · {res.phone} ·{' '}
                            {res.email}
                          </p>
                          {res.occasionNote && (
                            <p className="text-xs text-ink-subtle italic pt-1">
                              &ldquo;{res.occasionNote}&rdquo;
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              type: 'reservation',
                              id: res.id,
                              label: `${res.reservationCode} (${res.guestName})`,
                            })
                          }
                          aria-label={`Cancel reservation ${res.reservationCode}`}
                          className="p-2 rounded-lg border border-forest-border bg-forest-inset text-ink-subtle hover:text-red-300 hover:border-red-400/50 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </Card>
                    ))
                  )}
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-accent-mint" />
                    <h2 className="font-display text-2xl font-medium text-ink">
                      Private Dining Inquiries ({overview.inquiries.length})
                    </h2>
                  </div>
                  {overview.inquiries.length === 0 ? (
                    <Card className="p-8 text-center text-sm text-ink-muted">
                      No private dining inquiries received yet.
                    </Card>
                  ) : (
                    overview.inquiries.map((inq) => (
                      <Card key={inq.id} className="p-5 space-y-2">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-display text-lg font-medium text-ink">
                            {inq.name}
                          </h3>
                          {inq.partySize && (
                            <span className="text-xs text-accent-rose tabular-nums">
                              {inq.partySize} Guests
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-accent-mint">{inq.email}</p>
                        <p className="text-xs text-ink-muted leading-relaxed">
                          {inq.message}
                        </p>
                        <p className="text-[11px] text-ink-subtle tabular-nums pt-1">
                          {formatDate(inq.createdAt)}
                        </p>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Tab 4: Reviews & Audit Trail */}
            {activeTab === 'reviews' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-6 space-y-4">
                  <h2 className="font-display text-2xl font-medium text-ink">
                    Guest Reviews Moderation ({overview.reviews.length})
                  </h2>
                  {overview.reviews.map((rev) => (
                    <Card key={rev.id} className="p-5 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-1.5 text-xs text-accent-copper">
                            <Star className="w-3.5 h-3.5 fill-accent-copper" />
                            <span className="font-semibold tabular-nums">
                              {rev.rating}.0
                            </span>
                            <span className="text-ink-subtle">·</span>
                            <span className="text-accent-mint">
                              {rev.dishName}
                            </span>
                          </div>
                          <h3 className="font-display text-lg font-medium text-ink mt-1">
                            {rev.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              type: 'review',
                              id: rev.id,
                              label: `review by ${rev.guestName}`,
                            })
                          }
                          aria-label={`Remove review ${rev.title}`}
                          className="p-2 rounded-lg border border-forest-border bg-forest-inset text-ink-subtle hover:text-red-300 hover:border-red-400/50 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-ink-muted leading-relaxed">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                      <p className="text-xs text-ink-subtle">
                        {rev.guestName} · {rev.neighborhood}
                      </p>
                    </Card>
                  ))}
                </div>

                <div className="lg:col-span-6 space-y-4">
                  <h2 className="font-display text-2xl font-medium text-ink">
                    Operations Audit Trail
                  </h2>
                  <Card className="divide-y divide-forest-border rounded-xl shadow-lg shadow-black/10">
                    {overview.activityLogs.map((log) => (
                      <div key={log.id} className="p-4 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-accent-rose">
                            {log.actor}
                          </span>
                          <span className="text-ink-subtle tabular-nums">
                            {formatDate(log.timestamp)}
                          </span>
                        </div>
                        <p className="text-sm text-ink">{log.action}</p>
                        <p className="text-xs text-accent-mint">{log.target}</p>
                      </div>
                    ))}
                  </Card>
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>

      <DishEditorModal
        open={editorOpen}
        editingItem={editingItem}
        token={token}
        onClose={() => setEditorOpen(false)}
        onSaved={() => {
          void Promise.all([loadOverview(), refreshMenu()]);
        }}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Confirm Removal"
        description={
          confirmDelete
            ? `Remove "${confirmDelete.label}" from live records? This action updates the database immediately.`
            : ''
        }
        confirmLabel="Confirm Remove"
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}

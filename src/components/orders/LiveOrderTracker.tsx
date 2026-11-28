import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  BellRing,
  Bike,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  ExternalLink,
  Flame,
  MapPin,
  PackageCheck,
  Phone,
  Radio,
  Receipt,
  RotateCw,
  Sparkles,
  Truck,
} from 'lucide-react';
import { Card } from '../ui/Card.tsx';
import { Button } from '../ui/Button.tsx';
import {
  ORDER_TRACKER_STAGES,
  type OrderKitchenStage,
  type OrderRecord,
  type OrderStage,
} from '../../types/index.ts';
import { formatPrice } from '../../utils/formatters.ts';
import {
  getStageDescription,
  normalizeOrderStage,
} from '../../utils/orderHelpers.ts';
import {
  getOrderSocket,
  joinOrderTrackingRoom,
  leaveOrderTrackingRoom,
  subscribeToOrderStatus,
} from '../../utils/socket.ts';

interface LiveOrderTrackerProps {
  order: OrderRecord;
  onAdvanceStage?: (orderId: string, nextStatus?: OrderKitchenStage) => void;
  showAdminControls?: boolean;
}

const STAGE_ICONS: Record<OrderStage, typeof Receipt> = {
  'Order placed': Receipt,
  'Order accepted': BellRing,
  'Food is being prepared': Flame,
  'Food is packed': PackageCheck,
  'Out for delivery': Truck,
  'Delivered': Sparkles,
};

function formatStageTime(isoString?: string): string {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(d);
  } catch {
    return '';
  }
}

export function LiveOrderTracker({
  order: initialOrder,
  onAdvanceStage,
  showAdminControls = false,
}: LiveOrderTrackerProps) {
  const [order, setOrder] = useState<OrderRecord>(initialOrder);
  const [socketConnected, setSocketConnected] = useState<boolean>(false);
  const [lastLivePing, setLastLivePing] = useState<Date>(new Date());
  const [detailsExpanded, setDetailsExpanded] = useState<boolean>(false);

  // Sync internal state if prop updates
  useEffect(() => {
    setOrder(initialOrder);
  }, [initialOrder]);

  // Join Socket.IO real-time tracking room
  useEffect(() => {
    if (!order.id) return;
    joinOrderTrackingRoom(order.id);

    const socket = getOrderSocket();
    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => setSocketConnected(false);

    if (socket && typeof socket.on === 'function') {
      if (socket.connected) setSocketConnected(true);
      socket.on('connect', handleConnect);
      socket.on('disconnect', handleDisconnect);
    }

    const unsubscribe = subscribeToOrderStatus(({ order: updatedOrder }) => {
      if (
        updatedOrder.id === order.id ||
        updatedOrder.orderNumber === order.orderNumber
      ) {
        setOrder((current) => ({
          ...current,
          ...updatedOrder,
          stageTimestamps: {
            ...current.stageTimestamps,
            ...updatedOrder.stageTimestamps,
          },
        }));
        setLastLivePing(new Date());
      }
    });

    return () => {
      leaveOrderTrackingRoom(order.id);
      unsubscribe();
      if (socket && typeof socket.off === 'function') {
        socket.off('connect', handleConnect);
        socket.off('disconnect', handleDisconnect);
      }
    };
  }, [order.id, order.orderNumber]);

  const currentStage = normalizeOrderStage(order.status);
  const currentStageIndex = ORDER_TRACKER_STAGES.indexOf(currentStage);
  const progressPercent = Math.round(
    ((currentStageIndex + 1) / ORDER_TRACKER_STAGES.length) * 100,
  );
  const isComplete = currentStage === 'Delivered';

  const timestamps = order.stageTimestamps || {};

  return (
    <Card className="p-5 sm:p-7 md:p-8 space-y-6 bg-forest-inset border-accent-copper/45 shadow-2xl shadow-black/25">
      {/* Tracker Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-forest-border">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-copper">
              Live Order Tracker
            </span>
            <span className="text-ink-subtle">·</span>
            <span className="text-xs font-medium text-ink-muted tabular-nums">
              #{order.orderNumber}
            </span>
            <span className="text-ink-subtle">·</span>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-forest-soft border border-accent-emerald/40 text-[11px] text-accent-mint">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-mint opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-mint"></span>
              </span>
              <span>{socketConnected ? 'Socket.IO Live' : 'Real-Time Sync'}</span>
            </div>
            <span className="text-[10px] text-ink-subtle tabular-nums">
              MongoDB Synced
            </span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink mt-1.5">
            {order.diningMode === 'delivery'
              ? 'Kolkata Valet Delivery'
              : order.diningMode === 'pickup'
                ? 'Curbside Takeaway Pickup'
                : 'Dine-In Table Service'}
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Guest: <span className="text-ink font-medium">{order.customerName}</span> ·{' '}
            {order.phone}
          </p>
        </div>

        <div className="text-left sm:text-right shrink-0">
          <p className="text-xs text-ink-subtle">Total Amount</p>
          <p className="font-display text-2xl sm:text-3xl font-medium text-accent-rose tabular-nums">
            {formatPrice(order.total)}
          </p>
          <p className="text-[11px] text-accent-mint tabular-nums mt-0.5">
            Stage {currentStageIndex + 1} of 6 · {progressPercent}% Completed
          </p>
        </div>
      </div>

      {/* Progress Bar Header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-ink">
            Current Stage:{' '}
            <span className="text-accent-rose font-semibold">{currentStage}</span>
          </span>
          <span className="text-ink-subtle tabular-nums text-[11px]">
            Updated {formatStageTime(order.updatedAt || timestamps[currentStage]) || 'Just now'}
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-forest-soft border border-forest-border overflow-hidden p-0.5">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-accent-emerald via-accent-copper to-accent-rose"
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* DESKTOP PROGRESS TIMELINE (Horizontal) */}
      {/* ========================================================================= */}
      <div className="hidden md:block pt-2">
        <div className="grid grid-cols-6 gap-2 relative">
          {ORDER_TRACKER_STAGES.map((stage, idx) => {
            const isCompleted = idx < currentStageIndex;
            const isCurrent = idx === currentStageIndex;
            const isUpcoming = idx > currentStageIndex;
            const Icon = STAGE_ICONS[stage];
            const timestamp = timestamps[stage];

            return (
              <div
                key={stage}
                className="flex flex-col items-center text-center space-y-2.5 relative group"
              >
                {/* Connector line behind circles */}
                {idx < ORDER_TRACKER_STAGES.length - 1 && (
                  <div
                    className={`absolute top-5 left-1/2 w-full h-[2px] -z-0 transition-colors duration-500 ${
                      idx < currentStageIndex
                        ? 'bg-accent-emerald'
                        : idx === currentStageIndex
                          ? 'bg-gradient-to-r from-accent-copper to-forest-border'
                          : 'bg-forest-tint'
                    }`}
                  />
                )}

                {/* Step Circle */}
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 z-10 border ${
                    isCompleted
                      ? 'bg-forest-soft border-accent-emerald text-accent-mint shadow-md shadow-accent-emerald/20'
                      : isCurrent
                        ? 'bg-accent-copper/15 border-accent-copper text-accent-rose ring-4 ring-accent-copper/20 shadow-lg shadow-accent-copper/25'
                        : 'bg-forest-inset border-forest-border text-ink-subtle/60'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-4 h-4 stroke-[2.5]" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                </div>

                {/* Step Name & Time */}
                <div className="space-y-0.5">
                  <p
                    className={`text-xs font-medium leading-tight ${
                      isCurrent
                        ? 'text-ink font-semibold'
                        : isCompleted
                          ? 'text-accent-mint'
                          : 'text-ink-subtle'
                    }`}
                  >
                    {stage}
                  </p>
                  <p className="text-[11px] text-ink-muted/70 tabular-nums">
                    {timestamp ? (
                      formatStageTime(timestamp)
                    ) : isCurrent ? (
                      <span className="text-accent-rose animate-pulse">In Progress</span>
                    ) : (
                      'Pending'
                    )}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MOBILE PROGRESS TIMELINE (Vertical Stepper Layout) */}
      {/* ========================================================================= */}
      <div className="block md:hidden space-y-3 pt-2">
        <div className="relative pl-6 space-y-4">
          {/* Vertical Connecting Track */}
          <div className="absolute left-3 top-3 bottom-3 w-[2px] bg-forest-tint" />

          {ORDER_TRACKER_STAGES.map((stage, idx) => {
            const isCompleted = idx < currentStageIndex;
            const isCurrent = idx === currentStageIndex;
            const isUpcoming = idx > currentStageIndex;
            const Icon = STAGE_ICONS[stage];
            const timestamp = timestamps[stage];

            return (
              <div
                key={stage}
                className={`relative flex items-start gap-3.5 p-3 rounded-md transition-all ${
                  isCurrent
                    ? 'bg-forest-tint border border-accent-copper/60 shadow-md shadow-accent-copper/20'
                    : isCompleted
                      ? 'bg-forest-inset/70 border border-accent-emerald/30'
                      : 'opacity-60 border border-transparent'
                }`}
              >
                {/* Left Dot / Icon */}
                <div
                  className={`-ml-[25px] w-7 h-7 rounded-full flex items-center justify-center shrink-0 z-10 border text-xs ${
                    isCompleted
                      ? 'bg-forest-soft border-accent-emerald text-accent-mint'
                      : isCurrent
                        ? 'bg-accent-copper/15 border-accent-copper text-accent-rose ring-2 ring-accent-copper/30'
                        : 'bg-forest-inset border-forest-border text-ink-subtle'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  ) : (
                    <Icon className="w-3.5 h-3.5" />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-xs font-semibold ${
                        isCurrent
                          ? 'text-ink'
                          : isCompleted
                            ? 'text-accent-mint'
                            : 'text-ink-subtle'
                      }`}
                    >
                      {idx + 1}. {stage}
                    </p>
                    <span className="text-[11px] text-ink-muted tabular-nums shrink-0">
                      {timestamp ? (
                        formatStageTime(timestamp)
                      ) : isCurrent ? (
                        <span className="text-accent-rose font-medium">Active</span>
                      ) : (
                        '—'
                      )}
                    </span>
                  </div>
                  <p className="text-[11px] text-ink-subtle mt-0.5 leading-relaxed">
                    {getStageDescription(stage, order.diningMode)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* Current Stage Status Callout */}
      {/* ========================================================================= */}
      <div className="p-4 rounded-md bg-forest-soft border border-forest-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-forest-tint border border-accent-copper/40 flex items-center justify-center text-accent-copper shrink-0 mt-0.5">
            <Radio className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <p className="text-xs font-medium text-accent-rose">
              Live Kitchen &amp; Valet Status
            </p>
            <p className="text-sm font-medium text-ink mt-0.5">
              {getStageDescription(currentStage, order.diningMode)}
            </p>
            {order.locationDetail && (
              <p className="text-xs text-ink-subtle mt-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-accent-copper shrink-0" />
                <span className="truncate">{order.locationDetail}</span>
              </p>
            )}
          </div>
        </div>

        {/* Admin or Demo Advance Stage Button */}
        {onAdvanceStage && !isComplete && (
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="gold"
              size="sm"
              onClick={() => onAdvanceStage(order.id)}
              className="text-xs font-medium whitespace-nowrap"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Advance to Next Stage
            </Button>
          </div>
        )}
      </div>

      {/* Toggle Order Breakdown */}
      <div className="pt-2 border-t border-forest-border flex flex-wrap items-center justify-between gap-3 text-xs">
        <button
          type="button"
          onClick={() => setDetailsExpanded((prev) => !prev)}
          className="text-accent-rose hover:text-ink font-medium transition-colors cursor-pointer"
        >
          {detailsExpanded ? 'Hide Course Items ▲' : `View ${order.items.length} Course Items ▼`}
        </button>

        <div className="text-ink-subtle text-[11px] tabular-nums">
          Placed at {formatStageTime(order.createdAt || timestamps['Order placed'])}
        </div>
      </div>

      {detailsExpanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="pt-2 space-y-2 border-t border-forest-border"
        >
          <ul className="divide-y divide-forest-tint text-xs">
            {order.items.map((it, idx) => (
              <li
                key={`${it.id}-${idx}`}
                className="py-2 flex items-center justify-between gap-2"
              >
                <div className="truncate">
                  <span className="text-ink font-medium">
                    {it.quantity}× {it.name}
                  </span>
                  {it.preparation && it.preparation !== "Chef's Standard" && (
                    <span className="text-ink-muted ml-2 text-[11px]">
                      ({it.preparation})
                    </span>
                  )}
                </div>
                <span className="text-accent-rose tabular-nums shrink-0">
                  {formatPrice(it.price * it.quantity)}
                </span>
              </li>
            ))}
          </ul>
        </motion.div>
      )}
    </Card>
  );
}

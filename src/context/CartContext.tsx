import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  CartItem,
  GuestReview,
  MenuItem,
  OrderKitchenStage,
  OrderRecord,
  PreparationStyle,
  ReservationAvailability,
  ReservationRecord,
} from '../types/index.ts';
import {
  calculateOrderTotals,
  getNextKitchenStage,
  type CheckoutInput,
  type OrderTotals,
} from '../utils/orderHelpers.ts';
import {
  generateReservationCode,
  SEATING_ZONES,
  type ReservationInput,
} from '../utils/reservationHelpers.ts';
import { SEED_REVIEWS } from '../data/seedReviews.ts';
import { SEED_MENU_ITEMS } from '../data/seedCatalog.ts';
import { apiRequest } from '../utils/apiClient.ts';
import { subscribeToOrderStatus } from '../utils/socket.ts';
import { useAuth } from './AuthContext.tsx';

const CART_STORAGE_KEY = 'tastybites_cart_v1';
const ORDERS_STORAGE_KEY = 'tastybites_orders_v1';
const REVIEWS_STORAGE_KEY = 'tastybites_reviews_v1';
const SAVED_STORAGE_KEY = 'tastybites_saved_v1';
const RESERVATIONS_STORAGE_KEY = 'tastybites_reservations_v1';
const PROMO_STORAGE_KEY = 'tastybites_privilege_v1';
const TIP_STORAGE_KEY = 'tastybites_tip_v1';

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export interface ToastNotification {
  id: string;
  title: string;
  subtitle: string;
  image?: string;
  actionType: 'cart' | 'saved';
}

interface CartContextValue {
  menuItems: MenuItem[];
  refreshMenu: () => Promise<void>;
  cartItems: CartItem[];
  totals: OrderTotals;
  privilegeCode: string;
  tipPercent: number;
  isDrawerOpen: boolean;
  lastAddedId: string | null;
  toast: ToastNotification | null;
  orders: OrderRecord[];
  reviews: GuestReview[];
  savedIds: string[];
  reservations: ReservationRecord[];
  reservationAvailability: ReservationAvailability[];
  quickViewItem: MenuItem | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  dismissToast: () => void;
  openQuickView: (item: MenuItem) => void;
  closeQuickView: () => void;
  toggleSaved: (itemId: string) => void;
  isSaved: (itemId: string) => boolean;
  setPrivilegeCode: (code: string) => void;
  setTipPercent: (pct: number) => void;
  addToCart: (
    item: MenuItem,
    quantity?: number,
    preparation?: PreparationStyle,
  ) => void;
  addMultipleToCart: (items: MenuItem[]) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  updatePreparation: (itemId: string, preparation: PreparationStyle) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  placeOrder: (input: CheckoutInput, splitGuests?: number) => Promise<OrderRecord>;
  advanceOrderStatus: (orderId: string, nextStatus?: OrderKitchenStage) => void;
  createReservation: (
    input: ReservationInput & { dateLabel: string },
  ) => ReservationRecord;
  cancelReservation: (reservationId: string) => void;
  addReview: (input: {
    dishId: string;
    guestName: string;
    neighborhood: string;
    rating: number;
    title: string;
    comment: string;
    visitContext: string;
  }) => GuestReview;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [menuItems, setMenuItems] = useState<MenuItem[]>(SEED_MENU_ITEMS);
  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(CART_STORAGE_KEY, []),
  );
  const [orderState, setOrderState] = useState<{
    ownerId: string | null;
    records: OrderRecord[];
  }>(() => ({ ownerId: user?.id ?? null, records: [] }));
  const orders =
    orderState.ownerId === (user?.id ?? null) ? orderState.records : [];
  const setOrders = (
    update: (previous: OrderRecord[]) => OrderRecord[],
  ): void => {
    const ownerId = user?.id ?? null;
    setOrderState((current) => ({
      ownerId,
      records:
        current.ownerId === ownerId ? update(current.records) : update([]),
    }));
  };
  const [reviews, setReviews] = useState<GuestReview[]>(() =>
    readStorage<GuestReview[]>(REVIEWS_STORAGE_KEY, SEED_REVIEWS),
  );
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    readStorage<string[]>(SAVED_STORAGE_KEY, []),
  );
  // Only reservations made from THIS browser session (e.g. for the
  // post-booking confirmation screen). This is never a fetch of every
  // guest's reservations — see reservationAvailability for the public,
  // PII-free seat-count data, and /api/reservations/mine for a signed-in
  // guest's own bookings (used on the Account page).
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [reservationAvailability, setReservationAvailability] = useState<
    ReservationAvailability[]
  >([]);
  const [privilegeCode, setPrivilegeCodeState] = useState<string>(() =>
    readStorage<string>(PROMO_STORAGE_KEY, ''),
  );
  const [tipPercent, setTipPercentState] = useState<number>(() =>
    readStorage<number>(TIP_STORAGE_KEY, 0),
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [quickViewItem, setQuickViewItem] = useState<MenuItem | null>(null);
  const [lastAddedId, setLastAddedId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastNotification | null>(null);

  const refreshMenu = async () => {
    try {
      const res = await apiRequest<{ items: MenuItem[] }>('/api/menu');
      if (Array.isArray(res.items) && res.items.length > 0) {
        setMenuItems(res.items);
      }
    } catch {
      // Keep local seed catalog if server unavailable
    }
  };

  useEffect(() => {
    void refreshMenu();
    apiRequest<{ reviews: GuestReview[] }>('/api/reviews')
      .then((res) => {
        if (Array.isArray(res.reviews) && res.reviews.length > 0) {
          setReviews(res.reviews);
        }
      })
      .catch(() => {});
    // Public, PII-free seat-availability data only — never the full guest
    // reservation list (that would leak every guest's name/phone/email).
    apiRequest<{ reservations: ReservationAvailability[] }>(
      '/api/reservations/availability',
    )
      .then((res) => {
        if (Array.isArray(res.reservations)) {
          setReservationAvailability(res.reservations);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToOrderStatus(({ order: incomingOrder }) => {
      if (!incomingOrder?.id) return;
      setOrders((prev) => {
        const idx = prev.findIndex(
          (o) =>
            o.id === incomingOrder.id ||
            o.orderNumber === incomingOrder.orderNumber,
        );
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            ...incomingOrder,
            stageTimestamps: {
              ...(updated[idx].stageTimestamps || {}),
              ...(incomingOrder.stageTimestamps || {}),
            },
          };
          return updated;
        }
        return prev;
      });
    });
    return () => unsubscribe();
  }, [user?.id]);

  useEffect(() => {
    setOrderState({ ownerId: user?.id ?? null, records: [] });
  }, [user?.id]);

  useEffect(() => {
    try {
      window.localStorage.removeItem(ORDERS_STORAGE_KEY);
      window.localStorage.removeItem(RESERVATIONS_STORAGE_KEY);
    } catch {
      // Ignore storage access failures.
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
    } catch {
      // Ignore storage quota errors
    }
  }, [reviews]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        PROMO_STORAGE_KEY,
        JSON.stringify(privilegeCode),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [privilegeCode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(TIP_STORAGE_KEY, JSON.stringify(tipPercent));
    } catch {
      // Ignore storage quota errors
    }
  }, [tipPercent]);

  useEffect(() => {
    if (!lastAddedId) return;
    const timer = window.setTimeout(() => setLastAddedId(null), 1600);
    return () => window.clearTimeout(timer);
  }, [lastAddedId]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const totals = useMemo(
    () => calculateOrderTotals(cartItems, { privilegeCode, tipPercent }),
    [cartItems, privilegeCode, tipPercent],
  );

  const setPrivilegeCode = (code: string) => {
    setPrivilegeCodeState(code.trim().toUpperCase());
  };

  const setTipPercent = (pct: number) => {
    setTipPercentState(Math.max(0, Math.min(30, pct)));
  };

  const addToCart = (
    item: MenuItem,
    quantity = 1,
    preparation?: PreparationStyle,
  ) => {
    if (!item.availability) return;
    const safeQty = Math.max(1, Math.floor(quantity));
    setCartItems((prev) => {
      const existing = prev.find((entry) => entry.item.id === item.id);
      if (existing) {
        return prev.map((entry) =>
          entry.item.id === item.id
            ? {
                ...entry,
                quantity: entry.quantity + safeQty,
                preparation: preparation ?? entry.preparation,
              }
            : entry,
        );
      }
      return [...prev, { item, quantity: safeQty, preparation }];
    });
    setLastAddedId(item.id);
    setToast({
      id: `toast-${Date.now()}`,
      title: `Added ${safeQty > 1 ? `${safeQty}× ` : ''}${item.name}`,
      subtitle:
        preparation && preparation !== "Chef's Standard"
          ? `${preparation} · Ready in order bag`
          : 'Ready in your order bag',
      image: item.image,
      actionType: 'cart',
    });
  };

  const addMultipleToCart = (items: MenuItem[]) => {
    const available = items.filter((item) => item.availability);
    if (available.length === 0) return;
    setCartItems((prev) => {
      const next = [...prev];
      for (const dish of available) {
        const idx = next.findIndex((entry) => entry.item.id === dish.id);
        if (idx >= 0) {
          next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        } else {
          next.push({ item: dish, quantity: 1 });
        }
      }
      return next;
    });
    setLastAddedId(available[0].id);
    setIsDrawerOpen(true);
  };

  const toggleSaved = (itemId: string) => {
    const wasSaved = savedIds.includes(itemId);
    setSavedIds((prev) =>
      wasSaved ? prev.filter((id) => id !== itemId) : [itemId, ...prev],
    );
    if (!wasSaved) {
      const dish = menuItems.find((d) => d.id === itemId);
      if (dish) {
        setToast({
          id: `toast-${Date.now()}`,
          title: `Saved ${dish.name}`,
          subtitle: 'Added to your evening shortlist',
          image: dish.image,
          actionType: 'saved',
        });
      }
    }
  };

  const isSaved = (itemId: string) => savedIds.includes(itemId);

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      setCartItems((prev) => prev.filter((entry) => entry.item.id !== itemId));
      return;
    }
    setCartItems((prev) =>
      prev.map((entry) =>
        entry.item.id === itemId ? { ...entry, quantity } : entry,
      ),
    );
  };

  const updatePreparation = (itemId: string, preparation: PreparationStyle) => {
    setCartItems((prev) =>
      prev.map((entry) =>
        entry.item.id === itemId ? { ...entry, preparation } : entry,
      ),
    );
  };

  const removeFromCart = (itemId: string) => {
    setCartItems((prev) => prev.filter((entry) => entry.item.id !== itemId));
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const placeOrder = (
    input: CheckoutInput,
    splitGuests = 1,
  ): Promise<OrderRecord> => {
    return apiRequest<{ order: OrderRecord }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        customerName: input.customerName.trim(),
        phone: input.phone.trim(),
        diningMode: input.diningMode,
        locationDetail:
          input.locationDetail.trim() ||
          (input.diningMode === 'pickup'
            ? '307, R.R. Plot Housing Society, Sector H, East Kolkata Township'
            : ''),
        paymentMethod: input.paymentMethod,
        notes: input.notes.trim(),
        items: cartItems.map((entry) => ({
        id: entry.item.id,
        quantity: entry.quantity,
        preparation: entry.preparation,
        })),
        privilegeCode,
        tipPercent,
        splitGuests,
      }),
    }).then(({ order }) => {
      setOrders((prev) => [order, ...prev]);
      setCartItems([]);
      setPrivilegeCodeState('');
      setTipPercentState(0);
      setIsDrawerOpen(false);
      return order;
    });
  };

  const advanceOrderStatus = (
    orderId: string,
    nextStatus?: OrderKitchenStage,
  ) => {
    const now = new Date().toISOString();
    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id === orderId || ord.orderNumber === orderId) {
          const target = nextStatus || getNextKitchenStage(ord.status);
          return {
            ...ord,
            status: target,
            stageTimestamps: {
              ...(ord.stageTimestamps || {}),
              [target]: now,
            },
            updatedAt: now,
          };
        }
        return ord;
      }),
    );
    void apiRequest(`/api/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(nextStatus ? { status: nextStatus } : {}),
    }).catch(() => {});
  };

  const createReservation = (
    input: ReservationInput & { dateLabel: string },
  ): ReservationRecord => {
    const zone = SEATING_ZONES.find((z) => z.id === input.zoneId);
    const record: ReservationRecord = {
      id: `res-${Date.now()}`,
      reservationCode: generateReservationCode(Date.now()),
      guestName: input.guestName.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      date: input.date,
      dateLabel: input.dateLabel,
      timeSlot: input.timeSlot,
      zoneId: input.zoneId,
      zoneName: zone ? zone.name : 'Emerald Velvet Room',
      partySize: input.partySize,
      occasionNote: input.occasionNote.trim(),
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
    };
    setReservations((prev) => [record, ...prev]);
    setReservationAvailability((prev) => [
      {
        zoneId: record.zoneId,
        date: record.date,
        timeSlot: record.timeSlot,
        partySize: record.partySize,
        status: record.status,
      },
      ...prev,
    ]);
    void apiRequest('/api/reservations', {
      method: 'POST',
      body: JSON.stringify(record),
    }).catch(() => {});
    return record;
  };

  const cancelReservation = (reservationId: string) => {
    setReservations((prev) => prev.filter((res) => res.id !== reservationId));
    void apiRequest(`/api/reservations/${encodeURIComponent(reservationId)}`, {
      method: 'DELETE',
    }).catch(() => {});
  };

  const addReview = (input: {
    dishId: string;
    guestName: string;
    neighborhood: string;
    rating: number;
    title: string;
    comment: string;
    visitContext: string;
  }): GuestReview => {
    const matchedDish = menuItems.find((d) => d.id === input.dishId);
    const created: GuestReview = {
      id: `rev-${Date.now()}`,
      dishId: input.dishId || 'general',
      dishName: matchedDish ? matchedDish.name : 'Evening Dining Experience',
      guestName: input.guestName.trim(),
      neighborhood: input.neighborhood.trim() || 'Kolkata',
      rating: input.rating,
      title: input.title.trim(),
      comment: input.comment.trim(),
      visitContext: input.visitContext.trim() || 'Dinner Service',
      createdAt: new Date().toISOString(),
    };
    setReviews((prev) => [created, ...prev]);
    void apiRequest('/api/reviews', {
      method: 'POST',
      body: JSON.stringify(created),
    }).catch(() => {});
    return created;
  };

  return (
    <CartContext.Provider
      value={{
        menuItems,
        refreshMenu,
        cartItems,
        totals,
        privilegeCode,
        tipPercent,
        isDrawerOpen,
        lastAddedId,
        toast,
        orders,
        reviews,
        savedIds,
        reservations,
        reservationAvailability,
        quickViewItem,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        dismissToast: () => setToast(null),
        openQuickView: (item) => setQuickViewItem(item),
        closeQuickView: () => setQuickViewItem(null),
        toggleSaved,
        isSaved,
        setPrivilegeCode,
        setTipPercent,
        addToCart,
        addMultipleToCart,
        updateQuantity,
        updatePreparation,
        removeFromCart,
        clearCart,
        placeOrder,
        advanceOrderStatus,
        createReservation,
        cancelReservation,
        addReview,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}

export type UserRole = 'Admin' | 'User';

export type MenuCategory =
  | 'Starter'
  | 'Seafood'
  | 'Main Course'
  | 'Dessert & Beverage';

export const MENU_CATEGORIES: readonly MenuCategory[] = [
  'Starter',
  'Seafood',
  'Main Course',
  'Dessert & Beverage',
];

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  lastLoginAt?: string;
  updatedAt?: string;
}

export type DietaryProfile =
  | 'Vegetarian'
  | 'Seafood'
  | 'Signature Cut'
  | 'Botanical';

export const DIETARY_PROFILES: readonly DietaryProfile[] = [
  'Vegetarian',
  'Seafood',
  'Signature Cut',
  'Botanical',
];

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: MenuCategory;
  price: number;
  availability: boolean;
  image: string;
  featured: boolean;
  pairingNote?: string;
  prepTime?: string;
  dietary?: DietaryProfile;
  originNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  actor: string;
  target: string;
  timestamp: string;
}

export type PreparationStyle =
  | "Chef's Standard"
  | 'Light & Delicate'
  | 'Extra Hearth Sear'
  | 'Mild Spice';

export const PREPARATION_STYLES: readonly PreparationStyle[] = [
  "Chef's Standard",
  'Light & Delicate',
  'Extra Hearth Sear',
  'Mild Spice',
];

export type PriceTierFilter = 'all' | 'under-1200' | '1200-2500' | 'over-2500';

export interface CartItem {
  item: MenuItem;
  quantity: number;
  preparation?: PreparationStyle;
}

export type DiningMode = 'delivery' | 'pickup' | 'dine-in';
export type PaymentMethod = 'cod' | 'upi' | 'card-at-venue';
export const ORDER_TRACKER_STAGES = [
  'Order placed',
  'Order accepted',
  'Food is being prepared',
  'Food is packed',
  'Out for delivery',
  'Delivered',
] as const;

export type OrderStage = (typeof ORDER_TRACKER_STAGES)[number];

export type OrderKitchenStage =
  | OrderStage
  | 'Confirmed · Preparing'
  | 'Hearth & Plating'
  | 'Ready for Dispatch';

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  diningMode: DiningMode;
  locationDetail: string;
  paymentMethod: PaymentMethod;
  notes: string;
  items: Array<{
    id: string;
    name: string;
    category: MenuCategory;
    price: number;
    quantity: number;
    image: string;
    preparation?: PreparationStyle;
  }>;
  subtotal: number;
  discountAmount?: number;
  privilegeCode?: string;
  gstAmount: number;
  tipAmount?: number;
  total: number;
  complimentaryBread?: boolean;
  splitGuests?: number;
  status: OrderKitchenStage;
  stageTimestamps?: Partial<Record<string, string>>;
  updatedAt?: string;
  createdAt: string;
  /** Id of the signed-in account that placed this order. Used to scope "my orders" access. */
  userId?: string;
}

export interface OrderStatusUpdate {
  id: string;
  orderNumber: string;
  status: OrderKitchenStage;
  stageTimestamps?: Partial<Record<string, string>>;
  updatedAt?: string;
}

export type SeatingZoneId = 'velvet-room' | 'hearth-counter' | 'private-alcove';

export interface SeatingZoneInfo {
  id: SeatingZoneId;
  name: string;
  capacity: number;
  description: string;
}

export interface ReservationRecord {
  id: string;
  reservationCode: string;
  guestName: string;
  phone: string;
  email: string;
  date: string;
  dateLabel: string;
  timeSlot: string;
  zoneId: SeatingZoneId;
  zoneName: string;
  partySize: number;
  occasionNote: string;
  status: 'Confirmed';
  createdAt: string;
  /** Id of the signed-in account that made this reservation, if any. Used to scope "my reservations" access. */
  userId?: string;
}

/**
 * A PII-free projection of a reservation, used only to compute remaining seat
 * availability for the public booking widget. Never includes guest name,
 * phone, email or reservation code.
 */
export type ReservationAvailability = Pick<
  ReservationRecord,
  'zoneId' | 'date' | 'timeSlot' | 'partySize' | 'status'
>;

export interface GuestReview {
  id: string;
  dishId: string;
  dishName: string;
  guestName: string;
  neighborhood: string;
  rating: number;
  title: string;
  comment: string;
  visitContext: string;
  createdAt: string;
}

export interface PrivateInquiryRecord {
  id: string;
  name: string;
  email: string;
  partySize: string;
  message: string;
  createdAt: string;
}

export interface AuthSession {
  token: string;
  user: User;
}

export interface AdminOverviewMetrics {
  totalRevenue: number;
  totalOrders: number;
  activeOrders: number;
  totalDishes: number;
  availableDishes: number;
  totalReservations: number;
  reservedSeats: number;
  totalReviews: number;
  totalInquiries: number;
}


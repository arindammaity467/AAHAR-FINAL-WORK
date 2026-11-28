import type {
  AdminOverviewMetrics,
  DietaryProfile,
  GuestReview,
  MenuCategory,
  MenuItem,
  OrderRecord,
  PrivateInquiryRecord,
  ReservationRecord,
} from '../types/index.ts';
import { MENU_CATEGORIES } from '../types/index.ts';

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface DishFormInput {
  name: string;
  description: string;
  category: MenuCategory;
  price: string | number;
  image: string;
  availability: boolean;
  featured: boolean;
  pairingNote?: string;
  prepTime?: string;
  dietary?: DietaryProfile | '';
  originNote?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLoginInput(
  input: LoginInput,
): Partial<Record<keyof LoginInput, string>> {
  const errors: Partial<Record<keyof LoginInput, string>> = {};
  if (!EMAIL_RE.test(input.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!input.password || input.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  return errors;
}

export function validateRegisterInput(
  input: RegisterInput,
): Partial<Record<keyof RegisterInput, string>> {
  const errors: Partial<Record<keyof RegisterInput, string>> = {};
  if (!input.name.trim() || input.name.trim().length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).';
  }
  if (!EMAIL_RE.test(input.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!input.password || input.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export function validateDishInput(
  input: DishFormInput,
): Partial<Record<keyof DishFormInput, string>> {
  const errors: Partial<Record<keyof DishFormInput, string>> = {};
  if (!input.name.trim() || input.name.trim().length < 3) {
    errors.name = 'Dish title must be at least 3 characters.';
  }
  if (!input.description.trim() || input.description.trim().length < 15) {
    errors.description =
      'Please provide a culinary description of at least 15 characters.';
  }
  if (!(MENU_CATEGORIES as readonly string[]).includes(input.category)) {
    errors.category = 'Please choose a valid culinary category.';
  }
  const numericPrice = Number(input.price);
  if (!Number.isFinite(numericPrice) || numericPrice < 50 || numericPrice > 50000) {
    errors.price = 'Price must be between ₹50 and ₹50,000.';
  }
  if (!input.image.trim()) {
    errors.image = 'Please upload a dish photograph or provide an image URL.';
  }
  return errors;
}

export function computeAdminMetrics(data: {
  menu: MenuItem[];
  orders: OrderRecord[];
  reservations: ReservationRecord[];
  reviews: GuestReview[];
  inquiries: PrivateInquiryRecord[];
}): AdminOverviewMetrics {
  const totalRevenue = data.orders.reduce((sum, ord) => sum + (ord.total || 0), 0);
  const activeOrders = data.orders.filter(
    (ord) => ord.status !== 'Ready for Dispatch',
  ).length;
  const availableDishes = data.menu.filter((item) => item.availability).length;
  const reservedSeats = data.reservations.reduce(
    (sum, res) => sum + (res.partySize || 0),
    0,
  );

  return {
    totalRevenue,
    totalOrders: data.orders.length,
    activeOrders,
    totalDishes: data.menu.length,
    availableDishes,
    totalReservations: data.reservations.length,
    reservedSeats,
    totalReviews: data.reviews.length,
    totalInquiries: data.inquiries.length,
  };
}

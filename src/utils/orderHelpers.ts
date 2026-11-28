import type {
  CartItem,
  DiningMode,
  OrderKitchenStage,
  OrderRecord,
  OrderStatusUpdate,
  OrderStage,
  PaymentMethod,
} from '../types/index.ts';
import { formatPrice } from './formatters.ts';

export const COMPLIMENTARY_BREAD_THRESHOLD = 2500;

export function toPublicOrderStatus(order: OrderRecord): OrderStatusUpdate {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    stageTimestamps: order.stageTimestamps,
    updatedAt: order.updatedAt,
  };
}

export interface PrivilegeCodeResult {
  valid: boolean;
  normalizedCode: string;
  label: string;
  discountAmount: number;
  error?: string;
}

export function evaluatePrivilegeCode(
  rawCode: string,
  subtotal: number,
): PrivilegeCodeResult {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return {
      valid: false,
      normalizedCode: '',
      label: '',
      discountAmount: 0,
    };
  }
  if (subtotal <= 0) {
    return {
      valid: false,
      normalizedCode: code,
      label: '',
      discountAmount: 0,
      error: 'Add dishes to your bag before applying a privilege code.',
    };
  }
  if (code === 'EASTKOLKATA10') {
    return {
      valid: true,
      normalizedCode: code,
      label: '10% Guest Privilege',
      discountAmount: Math.round(subtotal * 0.1),
    };
  }
  if (code === 'CELLAR500') {
    if (subtotal < 3000) {
      return {
        valid: false,
        normalizedCode: code,
        label: '',
        discountAmount: 0,
        error: 'CELLAR500 applies on orders of ₹3,000 or more.',
      };
    }
    return {
      valid: true,
      normalizedCode: code,
      label: '₹500 Cellar & Hearth Credit',
      discountAmount: 500,
    };
  }
  if (code === 'TASTING15') {
    if (subtotal < 5000) {
      return {
        valid: false,
        normalizedCode: code,
        label: '',
        discountAmount: 0,
        error: 'TASTING15 applies on orders of ₹5,000 or more.',
      };
    }
    return {
      valid: true,
      normalizedCode: code,
      label: '15% Grand Tasting Privilege',
      discountAmount: Math.round(subtotal * 0.15),
    };
  }
  return {
    valid: false,
    normalizedCode: code,
    label: '',
    discountAmount: 0,
    error: 'Unrecognized code. Try EASTKOLKATA10 or CELLAR500.',
  };
}

export interface OrderTotals {
  itemCount: number;
  subtotal: number;
  discountAmount: number;
  appliedCode: string;
  appliedCodeLabel: string;
  gstAmount: number;
  tipAmount: number;
  total: number;
  complimentaryBreadUnlocked: boolean;
  amountToComplimentaryBread: number;
}

export function calculateOrderTotals(
  cartItems: CartItem[],
  options?: {
    privilegeCode?: string;
    tipPercent?: number;
  },
): OrderTotals {
  let itemCount = 0;
  let subtotal = 0;
  for (const entry of cartItems) {
    const qty = Math.max(0, Math.floor(entry.quantity));
    itemCount += qty;
    subtotal += entry.item.price * qty;
  }

  const promo = options?.privilegeCode
    ? evaluatePrivilegeCode(options.privilegeCode, subtotal)
    : {
        valid: false,
        normalizedCode: '',
        label: '',
        discountAmount: 0,
      };

  const discountAmount = promo.valid
    ? Math.min(subtotal, promo.discountAmount)
    : 0;
  const netSubtotal = Math.max(0, subtotal - discountAmount);
  const gstAmount = Math.round(netSubtotal * 0.05);
  const safeTipPct = Math.max(0, Math.min(30, options?.tipPercent ?? 0));
  const tipAmount = Math.round(netSubtotal * (safeTipPct / 100));
  const total = netSubtotal + gstAmount + tipAmount;

  return {
    itemCount,
    subtotal,
    discountAmount,
    appliedCode: promo.valid ? promo.normalizedCode : '',
    appliedCodeLabel: promo.valid ? promo.label : '',
    gstAmount,
    tipAmount,
    total,
    complimentaryBreadUnlocked: subtotal >= COMPLIMENTARY_BREAD_THRESHOLD,
    amountToComplimentaryBread: Math.max(
      0,
      COMPLIMENTARY_BREAD_THRESHOLD - subtotal,
    ),
  };
}

export function calculatePerGuestSplit(
  total: number,
  guestCount: number,
): number {
  const safeGuests = Math.max(1, Math.min(12, Math.floor(guestCount)));
  return Math.round(total / safeGuests);
}

export function normalizeOrderStage(current: string): OrderStage {
  if (
    current === 'Order placed' ||
    current === 'Order accepted' ||
    current === 'Food is being prepared' ||
    current === 'Food is packed' ||
    current === 'Out for delivery' ||
    current === 'Delivered'
  ) {
    return current;
  }
  if (current === 'Confirmed · Preparing') return 'Food is being prepared';
  if (current === 'Hearth & Plating') return 'Food is packed';
  if (current === 'Ready for Dispatch') return 'Out for delivery';
  return 'Order placed';
}

export function getNextKitchenStage(
  current: OrderKitchenStage | string,
): OrderKitchenStage {
  if (current === 'Confirmed · Preparing') return 'Hearth & Plating';
  if (current === 'Hearth & Plating') return 'Ready for Dispatch';
  if (current === 'Order placed') return 'Order accepted';
  if (current === 'Order accepted') return 'Food is being prepared';
  if (current === 'Food is being prepared') return 'Food is packed';
  if (current === 'Food is packed') return 'Out for delivery';
  if (current === 'Out for delivery') return 'Delivered';
  if (current === 'Delivered') return 'Delivered';
  return 'Order accepted';
}

export function getStageDescription(
  stage: OrderStage,
  diningMode: DiningMode = 'delivery',
): string {
  switch (stage) {
    case 'Order placed':
      return 'Order received & recorded in kitchen queue';
    case 'Order accepted':
      return 'Head Chef verified order & allocated prep station';
    case 'Food is being prepared':
      return 'Embers ignited, pasta rolled & courses fired to order';
    case 'Food is packed':
      return 'Sealed in temperature-controlled luxury containers';
    case 'Out for delivery':
      return diningMode === 'pickup'
        ? 'Awaiting guest collection at concierge desk'
        : diningMode === 'dine-in'
          ? 'Passed to dining room service captain'
          : 'Valet courier en route across East Kolkata';
    case 'Delivered':
      return diningMode === 'pickup'
        ? 'Order collected by guest with compliments'
        : diningMode === 'dine-in'
          ? 'Courses served at table. Bon appétit'
          : 'Successfully delivered to your Kolkata address';
  }
}

export interface CheckoutInput {
  customerName: string;
  phone: string;
  diningMode: DiningMode;
  locationDetail: string;
  paymentMethod: PaymentMethod;
  notes: string;
}

export function validateCheckoutInput(
  input: CheckoutInput,
): Partial<Record<keyof CheckoutInput, string>> {
  const errors: Partial<Record<keyof CheckoutInput, string>> = {};
  if (!input.customerName.trim() || input.customerName.trim().length < 2) {
    errors.customerName = 'Please enter the guest name for this order.';
  }

  const digitsOnly = input.phone.replace(/\D/g, '');
  if (digitsOnly.length < 10 || digitsOnly.length > 13) {
    errors.phone = 'Please enter a valid 10-digit mobile number.';
  }

  if (
    input.diningMode === 'delivery' &&
    (!input.locationDetail.trim() || input.locationDetail.trim().length < 10)
  ) {
    errors.locationDetail =
      'Please enter your complete Kolkata delivery address.';
  }

  if (input.diningMode === 'dine-in' && !input.locationDetail.trim()) {
    errors.locationDetail =
      'Please specify your preferred evening seating time or party size.';
  }

  return errors;
}

export function generateOrderNumber(seed = Date.now()): string {
  const suffix = String((seed % 9000) + 1000);
  return `AH-${suffix}`;
}

export function formatOrderReceiptText(order: OrderRecord): string {
  const lines: string[] = [
    'ĀAHĀR FINE DINING — GUEST TAX RECEIPT',
    '307, R.R. Plot Housing Society, Sector H, East Kolkata Township, Kolkata 700107',
    'Concierge: +91 9002856984',
    '------------------------------------------------------------',
    `Order Reference : #${order.orderNumber}`,
    `Status          : ${order.status}`,
    `Guest Name      : ${order.customerName}`,
    `Contact Mobile  : ${order.phone}`,
    `Service Mode    : ${order.diningMode.toUpperCase()}`,
    `Location Detail : ${order.locationDetail || 'East Kolkata Dining Room'}`,
    '------------------------------------------------------------',
    'ORDERED COURSES:',
  ];

  for (const item of order.items) {
    const prep = item.preparation ? ` [${item.preparation}]` : '';
    lines.push(
      `  ${item.quantity}x ${item.name}${prep} — ${formatPrice(item.price * item.quantity)}`,
    );
  }

  if (order.complimentaryBread) {
    lines.push('  1x Complimentary Artisanal Sourdough & Truffle Butter — Included');
  }

  lines.push('------------------------------------------------------------');
  lines.push(`Subtotal         : ${formatPrice(order.subtotal)}`);
  if (order.discountAmount && order.discountAmount > 0) {
    lines.push(
      `Privilege (${order.privilegeCode ?? 'PROMO'}) : -${formatPrice(order.discountAmount)}`,
    );
  }
  lines.push(`Restaurant GST   : ${formatPrice(order.gstAmount)}`);
  if (order.tipAmount && order.tipAmount > 0) {
    lines.push(`Kitchen Tip      : ${formatPrice(order.tipAmount)}`);
  }
  lines.push(`Total Payable    : ${formatPrice(order.total)}`);
  lines.push('------------------------------------------------------------');
  lines.push('Thank you for dining with ĀAHĀR Kolkata.');
  return lines.join('\n');
}

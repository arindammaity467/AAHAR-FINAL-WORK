import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_MENU_ITEMS } from '../data/seedCatalog.ts';
import {
  calculateOrderTotals,
  calculatePerGuestSplit,
  evaluatePrivilegeCode,
  formatOrderReceiptText,
  generateOrderNumber,
  getNextKitchenStage,
  getStageDescription,
  normalizeOrderStage,
  toPublicOrderStatus,
  validateCheckoutInput,
} from './orderHelpers.ts';

test('calculateOrderTotals computes item count, subtotal, 5% GST, and total in INR', () => {
  const totals = calculateOrderTotals([
    { item: SEED_MENU_ITEMS[0], quantity: 2 }, // 950 * 2 = 1900
    { item: SEED_MENU_ITEMS[11], quantity: 1 }, // 750 * 1 = 750
  ]);
  assert.equal(totals.itemCount, 3);
  assert.equal(totals.subtotal, 2650);
  assert.equal(totals.gstAmount, 133);
  assert.equal(totals.total, 2783);
  assert.equal(totals.complimentaryBreadUnlocked, true);
  assert.equal(totals.amountToComplimentaryBread, 0);
});

test('calculateOrderTotals applies EASTKOLKATA10 privilege and hospitality tip', () => {
  const promo = evaluatePrivilegeCode('eastkolkata10', 4000);
  assert.equal(promo.valid, true);
  assert.equal(promo.discountAmount, 400);

  const totals = calculateOrderTotals(
    [{ item: SEED_MENU_ITEMS[6], quantity: 1 }], // 3850
    { privilegeCode: 'EASTKOLKATA10', tipPercent: 10 },
  );
  // 3850 - 385 = 3465 net; 5% GST = 173; 10% tip = 347; total = 3985
  assert.equal(totals.discountAmount, 385);
  assert.equal(totals.gstAmount, 173);
  assert.equal(totals.tipAmount, 347);
  assert.equal(totals.total, 3985);
});

test('calculatePerGuestSplit and kitchen stage progression work cleanly', () => {
  assert.equal(calculatePerGuestSplit(4000, 4), 1000);
  assert.equal(getNextKitchenStage('Confirmed · Preparing'), 'Hearth & Plating');
  assert.equal(getNextKitchenStage('Hearth & Plating'), 'Ready for Dispatch');
});

test('public order status excludes customer and payment details', () => {
  const status = toPublicOrderStatus({
    id: 'ord-1',
    orderNumber: 'AH-1234',
    customerName: 'Guest Name',
    phone: '+91 90000 00000',
    diningMode: 'delivery',
    locationDetail: 'Private address',
    paymentMethod: 'cod',
    notes: 'Private order note',
    items: [],
    subtotal: 1000,
    gstAmount: 50,
    total: 1050,
    status: 'Order placed',
    stageTimestamps: { 'Order placed': '2026-01-01T10:00:00Z' },
    updatedAt: '2026-01-01T10:00:00Z',
    createdAt: '2026-01-01T10:00:00Z',
  });

  assert.deepEqual(status, {
    id: 'ord-1',
    orderNumber: 'AH-1234',
    status: 'Order placed',
    stageTimestamps: { 'Order placed': '2026-01-01T10:00:00Z' },
    updatedAt: '2026-01-01T10:00:00Z',
  });
});

test('Live Order Progress Tracker 6-stage lifecycle transitions through all stages in order', () => {
  assert.equal(getNextKitchenStage('Order placed'), 'Order accepted');
  assert.equal(getNextKitchenStage('Order accepted'), 'Food is being prepared');
  assert.equal(getNextKitchenStage('Food is being prepared'), 'Food is packed');
  assert.equal(getNextKitchenStage('Food is packed'), 'Out for delivery');
  assert.equal(getNextKitchenStage('Out for delivery'), 'Delivered');
  assert.equal(getNextKitchenStage('Delivered'), 'Delivered');
});

test('normalizeOrderStage maps both standard 6 stages and legacy strings correctly', () => {
  assert.equal(normalizeOrderStage('Order placed'), 'Order placed');
  assert.equal(normalizeOrderStage('Order accepted'), 'Order accepted');
  assert.equal(normalizeOrderStage('Food is being prepared'), 'Food is being prepared');
  assert.equal(normalizeOrderStage('Food is packed'), 'Food is packed');
  assert.equal(normalizeOrderStage('Out for delivery'), 'Out for delivery');
  assert.equal(normalizeOrderStage('Delivered'), 'Delivered');

  // Legacy mappings
  assert.equal(normalizeOrderStage('Confirmed · Preparing'), 'Food is being prepared');
  assert.equal(normalizeOrderStage('Hearth & Plating'), 'Food is packed');
  assert.equal(normalizeOrderStage('Ready for Dispatch'), 'Out for delivery');
  assert.equal(normalizeOrderStage('unknown-stage'), 'Order placed');
});

test('getStageDescription returns context-aware descriptions for delivery and pickup', () => {
  assert.match(getStageDescription('Order placed'), /Order received/i);
  assert.match(getStageDescription('Order accepted'), /Head Chef/i);
  assert.match(getStageDescription('Food is being prepared'), /Embers ignited/i);
  assert.match(getStageDescription('Food is packed'), /Sealed in temperature-controlled/i);
  assert.match(getStageDescription('Out for delivery', 'delivery'), /Valet courier/i);
  assert.match(getStageDescription('Out for delivery', 'pickup'), /concierge/i);
  assert.match(getStageDescription('Delivered', 'delivery'), /Kolkata address/i);
  assert.match(getStageDescription('Delivered', 'dine-in'), /Bon appétit/i);
});

test('formatOrderReceiptText outputs complete receipt summary in INR', () => {
  const txt = formatOrderReceiptText({
    id: 'ord-1',
    orderNumber: 'TB-2048',
    customerName: 'Arindam Maity',
    phone: '+91 9002856984',
    diningMode: 'pickup',
    locationDetail: 'East Kolkata Township',
    paymentMethod: 'upi',
    notes: '',
    items: [
      {
        id: 'dish-heirloom-burrata',
        name: 'Heirloom Burrata & Charred Fig',
        category: 'Starter',
        price: 950,
        quantity: 2,
        image: '/src/assets/images/starter_burrata_fig.jpg',
        preparation: 'Extra Hearth Sear',
      },
    ],
    subtotal: 1900,
    gstAmount: 95,
    total: 1995,
    status: 'Confirmed · Preparing',
    createdAt: '2026-11-19T12:00:00.000Z',
  });
  assert.match(txt, /TB-2048/);
  assert.match(txt, /Extra Hearth Sear/);
  assert.match(txt, /1,995/);
});

test('validateCheckoutInput checks guest name, Indian mobile digits, and delivery address', () => {
  const invalid = validateCheckoutInput({
    customerName: 'A',
    phone: '12345',
    diningMode: 'delivery',
    locationDetail: 'Short',
    paymentMethod: 'cod',
    notes: '',
  });
  assert.ok(invalid.customerName);
  assert.ok(invalid.phone);
  assert.ok(invalid.locationDetail);

  const validPickup = validateCheckoutInput({
    customerName: 'Ananya Chatterjee',
    phone: '+91 9002856984',
    diningMode: 'pickup',
    locationDetail: '',
    paymentMethod: 'upi',
    notes: 'No nuts',
  });
  assert.deepEqual(validPickup, {});
});

test('generateOrderNumber formats AH-XXXX identifier', () => {
  const code = generateOrderNumber(123456);
  assert.match(code, /^AH-\d{4}$/);
});

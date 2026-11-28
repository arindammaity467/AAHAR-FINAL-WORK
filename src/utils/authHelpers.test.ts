import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAdminMetrics,
  validateDishInput,
  validateLoginInput,
  validateRegisterInput,
} from './authHelpers.ts';
import { SEED_MENU_ITEMS } from '../data/seedCatalog.ts';
import { SEED_REVIEWS } from '../data/seedReviews.ts';

test('validateLoginInput rejects malformed email and short password', () => {
  const errors = validateLoginInput({ email: 'not-an-email', password: '123' });
  assert.ok(errors.email);
  assert.ok(errors.password);

  const ok = validateLoginInput({
    email: 'chef@tastybites.dining',
    password: 'TastyAdmin#2026',
  });
  assert.deepEqual(ok, {});
});

test('validateRegisterInput catches mismatched passwords and validates clean guest registration', () => {
  const mismatch = validateRegisterInput({
    name: 'A',
    email: 'bad',
    password: 'secret12',
    confirmPassword: 'secret99',
  });
  assert.ok(mismatch.name);
  assert.ok(mismatch.email);
  assert.ok(mismatch.confirmPassword);

  const valid = validateRegisterInput({
    name: 'Arindam Maity',
    email: 'arindam@example.com',
    password: 'Password123',
    confirmPassword: 'Password123',
  });
  assert.deepEqual(valid, {});
});

test('validateDishInput validates dish fields and INR bounds', () => {
  const bad = validateDishInput({
    name: 'Hi',
    description: 'Too short',
    category: 'Starter',
    price: '10',
    image: '',
    availability: true,
    featured: false,
  });
  assert.ok(bad.name);
  assert.ok(bad.description);
  assert.ok(bad.price);
  assert.ok(bad.image);

  const ok = validateDishInput({
    name: 'Charred Langoustine & Bisque',
    description: 'Wild Atlantic langoustine finished over white binchotan embers.',
    category: 'Seafood',
    price: 2200,
    image: '/uploads/langoustine.jpg',
    availability: true,
    featured: true,
  });
  assert.deepEqual(ok, {});
});

test('computeAdminMetrics aggregates revenue, active kitchen orders, and seats', () => {
  const metrics = computeAdminMetrics({
    menu: SEED_MENU_ITEMS,
    orders: [
      {
        id: 'o1',
        orderNumber: 'TB-1001',
        customerName: 'Guest One',
        phone: '9002856984',
        diningMode: 'delivery',
        locationDetail: 'Kolkata',
        paymentMethod: 'upi',
        notes: '',
        items: [],
        subtotal: 2000,
        gstAmount: 100,
        total: 2100,
        status: 'Confirmed · Preparing',
        createdAt: '2026-11-19T12:00:00Z',
      },
      {
        id: 'o2',
        orderNumber: 'TB-1002',
        customerName: 'Guest Two',
        phone: '9002856984',
        diningMode: 'pickup',
        locationDetail: 'Desk',
        paymentMethod: 'cod',
        notes: '',
        items: [],
        subtotal: 1000,
        gstAmount: 50,
        total: 1050,
        status: 'Ready for Dispatch',
        createdAt: '2026-11-19T12:00:00Z',
      },
    ],
    reservations: [
      {
        id: 'r1',
        reservationCode: 'TB-RES-101',
        guestName: 'Soumyajit',
        phone: '9002856984',
        email: 's@example.com',
        date: '2026-11-20',
        dateLabel: 'Fri, 20 Nov',
        timeSlot: '7:30 PM',
        zoneId: 'velvet-room',
        zoneName: 'Emerald Velvet Room',
        partySize: 4,
        occasionNote: '',
        status: 'Confirmed',
        createdAt: '2026-11-19T12:00:00Z',
      },
    ],
    reviews: SEED_REVIEWS,
    inquiries: [],
  });

  assert.equal(metrics.totalRevenue, 3150);
  assert.equal(metrics.totalOrders, 2);
  assert.equal(metrics.activeOrders, 1);
  assert.equal(metrics.totalDishes, 21);
  assert.equal(metrics.reservedSeats, 4);
  assert.equal(metrics.totalReviews, SEED_REVIEWS.length);
});

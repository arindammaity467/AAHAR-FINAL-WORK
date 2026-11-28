import test from 'node:test';
import assert from 'node:assert/strict';
import type { MenuItem } from '../types/index.ts';
import {
  filterMenuItems,
  formatPrice,
  validateImageFile,
} from './formatters.ts';

const SAMPLE_ITEMS: MenuItem[] = [
  {
    id: '1',
    name: 'Pugliese Burrata',
    description: 'Creamy burrata with black figs',
    category: 'Starter',
    price: 24,
    availability: true,
    image: '/dish1.jpg',
    featured: true,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: '2',
    name: 'Black Truffle Tagliolini',
    description: 'Hand-cut pasta with winter truffle',
    category: 'Main Course',
    price: 44.5,
    availability: false,
    image: '/dish2.jpg',
    featured: false,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
];

test('formatPrice formats Indian Rupees (INR) with en-IN grouping', () => {
  assert.equal(formatPrice(950), '₹950');
  assert.equal(formatPrice(1250), '₹1,250');
  assert.equal(formatPrice(1449.5), '₹1,449.50');
});

test('filterMenuItems filters by search, category, and availability', () => {
  assert.equal(filterMenuItems(SAMPLE_ITEMS, { category: 'Main Course' }).length, 1);
  assert.equal(filterMenuItems(SAMPLE_ITEMS, { availableOnly: true }).length, 1);
  assert.equal(filterMenuItems(SAMPLE_ITEMS, { search: 'truffle' })[0]?.id, '2');
});

test('validateImageFile validates MIME type and 5MB cap', () => {
  assert.equal(validateImageFile({ type: 'image/webp', size: 1024 }).valid, true);
  assert.equal(validateImageFile({ type: 'application/pdf', size: 1024 }).valid, false);
  assert.equal(validateImageFile({ type: 'image/jpeg', size: 6 * 1024 * 1024 }).valid, false);
});

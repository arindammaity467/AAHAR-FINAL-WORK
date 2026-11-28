import test from 'node:test';
import assert from 'node:assert/strict';
import { MENU_CATEGORIES } from '../types/index.ts';
import { SEED_MENU_ITEMS } from '../data/seedCatalog.ts';
import {
  getCategoryCounts,
  getFeaturedDishes,
  getRelatedDishes,
  validateContactForm,
} from './catalogHelpers.ts';

test('seed catalog contains 21 dishes spanning all 4 culinary categories', () => {
  assert.equal(SEED_MENU_ITEMS.length, 21);
  const counts = getCategoryCounts(SEED_MENU_ITEMS);
  for (const category of MENU_CATEGORIES) {
    assert.ok(
      counts[category] >= 1,
      `Expected at least 1 dish in category "${category}"`,
    );
  }
  for (const item of SEED_MENU_ITEMS) {
    assert.ok(
      item.image.startsWith('/src/assets/images/'),
      `Expected local asset path for ${item.name}`,
    );
  }
});

test('getFeaturedDishes returns only available featured dishes up to limit', () => {
  const featured = getFeaturedDishes(SEED_MENU_ITEMS, 6);
  assert.equal(featured.length, 6);
  assert.ok(featured.every((item) => item.featured && item.availability));
});

test('getRelatedDishes excludes current dish and respects limit', () => {
  const current = SEED_MENU_ITEMS[0];
  const related = getRelatedDishes(SEED_MENU_ITEMS, current, 3);
  assert.equal(related.length, 3);
  assert.ok(related.every((item) => item.id !== current.id));
});

test('validateContactForm catches invalid fields and passes clean inquiry', () => {
  const invalid = validateContactForm({
    name: 'A',
    email: 'not-an-email',
    partySize: '99',
    message: 'Hi',
  });
  assert.ok(invalid.name);
  assert.ok(invalid.email);
  assert.ok(invalid.partySize);
  assert.ok(invalid.message);

  const valid = validateContactForm({
    name: 'Eleanor Vance',
    email: 'eleanor@example.com',
    partySize: '6',
    message: 'We would love to reserve the chef table for Friday evening.',
  });
  assert.deepEqual(valid, {});
});

import { CURATED_TASTING_TRIO_IDS } from '../data/seedCatalog.ts';
import { getCuratedTrio } from './catalogHelpers.ts';
import { filterMenuItems } from './formatters.ts';

test('getCuratedTrio resolves available paired dishes in order', () => {
  const trio = getCuratedTrio(SEED_MENU_ITEMS, CURATED_TASTING_TRIO_IDS);
  assert.equal(trio.length, 3);
  assert.equal(trio[0].id, CURATED_TASTING_TRIO_IDS[0]);
  assert.equal(trio[2].id, CURATED_TASTING_TRIO_IDS[2]);
});

test('filterMenuItems supports dietary profile and savedOnly filtering', () => {
  const vegItems = filterMenuItems(SEED_MENU_ITEMS, { dietary: 'Vegetarian' });
  assert.ok(vegItems.length >= 4);
  assert.ok(vegItems.every((item) => item.dietary === 'Vegetarian'));

  const savedOnly = filterMenuItems(SEED_MENU_ITEMS, {
    savedOnly: true,
    savedIds: ['dish-saffron-scallops', 'dish-truffle-tagliolini'],
  });
  assert.equal(savedOnly.length, 2);
});

test('filterMenuItems supports priceTier and maxPrepMinutes filtering', () => {
  const under1200 = filterMenuItems(SEED_MENU_ITEMS, {
    priceTier: 'under-1200',
  });
  assert.ok(under1200.length > 0);
  assert.ok(under1200.every((item) => item.price < 1200));

  const expressDishes = filterMenuItems(SEED_MENU_ITEMS, {
    maxPrepMinutes: 16,
  });
  assert.ok(expressDishes.length > 0);
  for (const item of expressDishes) {
    const mins = Number((item.prepTime ?? '').match(/(\d+)/)?.[1] ?? 99);
    assert.ok(mins <= 16);
  }
});


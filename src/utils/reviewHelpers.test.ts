import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_REVIEWS } from '../data/seedReviews.ts';
import { calculateAverageRating, validateReviewInput } from './reviewHelpers.ts';

test('calculateAverageRating computes one-decimal mean and count', () => {
  const summary = calculateAverageRating(SEED_REVIEWS);
  assert.equal(summary.count, SEED_REVIEWS.length);
  assert.ok(summary.average >= 4.5 && summary.average <= 5.0);
  assert.deepEqual(calculateAverageRating([]), { average: 0, count: 0 });
});

test('validateReviewInput catches missing fields and accepts complete review', () => {
  const invalid = validateReviewInput({
    guestName: 'A',
    neighborhood: '',
    dishId: 'general',
    rating: 0,
    title: 'Ok',
    comment: 'Good',
    visitContext: 'Dinner',
  });
  assert.ok(invalid.guestName);
  assert.ok(invalid.rating);
  assert.ok(invalid.title);
  assert.ok(invalid.comment);

  const valid = validateReviewInput({
    guestName: 'Debashis Sen',
    neighborhood: 'Salt Lake',
    dishId: 'dish-saffron-scallops',
    rating: 5,
    title: 'Immaculate scallops and warm service',
    comment:
      'Every course arrived at the ideal temperature and the saffron emulsion was unforgettable.',
    visitContext: 'Anniversary Dinner',
  });
  assert.deepEqual(valid, {});
});

import type { GuestReview } from '../types/index.ts';

export function calculateAverageRating(reviews: GuestReview[]): {
  average: number;
  count: number;
} {
  if (reviews.length === 0) {
    return { average: 0, count: 0 };
  }
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  return {
    average: Number((sum / reviews.length).toFixed(1)),
    count: reviews.length,
  };
}

export interface ReviewFormInput {
  guestName: string;
  neighborhood: string;
  dishId: string;
  rating: number;
  title: string;
  comment: string;
  visitContext: string;
}

export function validateReviewInput(
  input: ReviewFormInput,
): Partial<Record<keyof ReviewFormInput, string>> {
  const errors: Partial<Record<keyof ReviewFormInput, string>> = {};
  if (!input.guestName.trim() || input.guestName.trim().length < 2) {
    errors.guestName = 'Please enter your name.';
  }
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    errors.rating = 'Please select a star rating from 1 to 5.';
  }
  if (!input.title.trim() || input.title.trim().length < 4) {
    errors.title = 'Please add a brief headline for your review.';
  }
  if (!input.comment.trim() || input.comment.trim().length < 12) {
    errors.comment = 'Please share at least 12 characters about your experience.';
  }
  return errors;
}

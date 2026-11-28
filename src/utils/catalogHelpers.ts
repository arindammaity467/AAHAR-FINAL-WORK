import { MENU_CATEGORIES, type MenuCategory, type MenuItem } from '../types/index.ts';

export function getFeaturedDishes(items: MenuItem[], limit = 6): MenuItem[] {
  const featured = items.filter((item) => item.featured && item.availability);
  return featured.slice(0, limit);
}

export function getCategoryCounts(
  items: MenuItem[],
): Record<MenuCategory, number> {
  const counts = {} as Record<MenuCategory, number>;
  for (const cat of MENU_CATEGORIES) {
    counts[cat] = 0;
  }
  for (const item of items) {
    counts[item.category] = (counts[item.category] ?? 0) + 1;
  }
  return counts;
}

export function getRelatedDishes(
  items: MenuItem[],
  currentItem: MenuItem,
  limit = 3,
): MenuItem[] {
  const sameCategory = items.filter(
    (item) => item.id !== currentItem.id && item.category === currentItem.category,
  );
  if (sameCategory.length >= limit) {
    return sameCategory.slice(0, limit);
  }
  const fallback = items.filter(
    (item) =>
      item.id !== currentItem.id &&
      item.category !== currentItem.category &&
      item.availability,
  );
  return [...sameCategory, ...fallback].slice(0, limit);
}

export function getCuratedTrio(
  items: MenuItem[],
  trioIds: readonly string[],
): MenuItem[] {
  return trioIds
    .map((id) => items.find((item) => item.id === id))
    .filter((item): item is MenuItem => Boolean(item && item.availability));
}

export interface ContactInquiryInput {
  name: string;
  email: string;
  partySize: string;
  message: string;
}

export function validateContactForm(
  input: ContactInquiryInput,
): Partial<Record<keyof ContactInquiryInput, string>> {
  const errors: Partial<Record<keyof ContactInquiryInput, string>> = {};
  if (!input.name.trim() || input.name.trim().length < 2) {
    errors.name = 'Please enter your full name.';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(input.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (input.partySize.trim()) {
    const count = Number(input.partySize);
    if (!Number.isInteger(count) || count < 1 || count > 40) {
      errors.partySize = 'Party size must be between 1 and 40 guests.';
    }
  }
  if (!input.message.trim() || input.message.trim().length < 10) {
    errors.message = 'Please share at least 10 characters about your inquiry.';
  }
  return errors;
}

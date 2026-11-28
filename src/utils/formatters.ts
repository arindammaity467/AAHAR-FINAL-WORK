import type { MenuCategory, MenuItem } from '../types/index.ts';

export function formatPrice(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  const hasFraction = Math.abs(amount % 1) > 0.001;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(amount);
}

export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function parsePrepMinutes(prepTime?: string): number | null {
  if (!prepTime) return null;
  const match = prepTime.match(/(\d+)/);
  return match ? Number(match[1]) : null;
}

export function filterMenuItems(
  items: MenuItem[],
  options: {
    search?: string;
    category?: MenuCategory | 'All';
    availableOnly?: boolean;
    dietary?: MenuItem['dietary'] | 'All';
    savedIds?: string[];
    savedOnly?: boolean;
    priceTier?: 'all' | 'under-1200' | '1200-2500' | 'over-2500';
    maxPrepMinutes?: number | null;
  },
): MenuItem[] {
  const normalizedSearch = (options.search ?? '').trim().toLowerCase();
  const category = options.category ?? 'All';
  const availableOnly = Boolean(options.availableOnly);
  const dietary = options.dietary ?? 'All';
  const savedOnly = Boolean(options.savedOnly);
  const savedSet = options.savedIds ? new Set(options.savedIds) : null;
  const priceTier = options.priceTier ?? 'all';
  const maxPrepMinutes = options.maxPrepMinutes ?? null;

  return items.filter((item) => {
    if (category !== 'All' && item.category !== category) {
      return false;
    }
    if (availableOnly && !item.availability) {
      return false;
    }
    if (dietary !== 'All' && item.dietary !== dietary) {
      return false;
    }
    if (savedOnly && (!savedSet || !savedSet.has(item.id))) {
      return false;
    }
    if (priceTier === 'under-1200' && item.price >= 1200) {
      return false;
    }
    if (
      priceTier === '1200-2500' &&
      (item.price < 1200 || item.price > 2500)
    ) {
      return false;
    }
    if (priceTier === 'over-2500' && item.price <= 2500) {
      return false;
    }
    if (maxPrepMinutes !== null) {
      const mins = parsePrepMinutes(item.prepTime);
      if (mins === null || mins > maxPrepMinutes) {
        return false;
      }
    }
    if (normalizedSearch.length > 0) {
      const hay =
        `${item.name} ${item.description} ${item.category} ${item.dietary ?? ''} ${item.originNote ?? ''}`.toLowerCase();
      if (!hay.includes(normalizedSearch)) {
        return false;
      }
    }
    return true;
  });
}

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

export function validateImageFile(file: {
  type: string;
  size: number;
}): { valid: boolean; error?: string } {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: 'Please choose a JPG, PNG, or WEBP image file.',
    };
  }
  if (file.size > MAX_BYTES) {
    return {
      valid: false,
      error: 'Image file exceeds the 5 MB maximum upload size.',
    };
  }
  return { valid: true };
}

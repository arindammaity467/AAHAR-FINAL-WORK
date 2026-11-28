import type {
  ReservationRecord,
  SeatingZoneId,
  SeatingZoneInfo,
} from '../types/index.ts';

export const SEATING_ZONES: readonly SeatingZoneInfo[] = [
  {
    id: 'velvet-room',
    name: 'Emerald Velvet Room',
    capacity: 22,
    description:
      'Candlelit banquettes beneath arched timber frames with full table service.',
  },
  {
    id: 'hearth-counter',
    name: "Chef's Hearth Counter",
    capacity: 8,
    description:
      'Front-row tasting seats facing the binchotan embers and plating pass.',
  },
  {
    id: 'private-alcove',
    name: 'Private Tasting Alcove',
    capacity: 8,
    description:
      'Semi-enclosed intimate alcove tailored for celebrations and cellar flights.',
  },
];

export const SERVICE_TIME_SLOTS: readonly string[] = [
  '5:30 PM',
  '6:30 PM',
  '7:30 PM',
  '8:30 PM',
  '9:30 PM',
];

export interface ServiceDateOption {
  iso: string;
  label: string;
}

export function getUpcomingServiceDates(
  referenceDate = new Date(),
  count = 7,
): ServiceDateOption[] {
  const results: ServiceDateOption[] = [];
  const cursor = new Date(referenceDate);
  cursor.setHours(12, 0, 0, 0);

  let guard = 0;
  while (results.length < count && guard < 21) {
    // Restaurant hours are Tuesday–Sunday; skip Mondays (day === 1)
    if (cursor.getDay() !== 1) {
      const iso = cursor.toISOString().slice(0, 10);
      const label = new Intl.DateTimeFormat('en-IN', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }).format(cursor);
      results.push({ iso, label });
    }
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }

  return results;
}

export function getRemainingZoneSeats(
  reservations: Pick<ReservationRecord, 'zoneId' | 'date' | 'timeSlot' | 'partySize'>[],
  zoneId: SeatingZoneId,
  date: string,
  timeSlot: string,
): number {
  const zone = SEATING_ZONES.find((z) => z.id === zoneId);
  if (!zone) return 0;
  const booked = reservations
    .filter(
      (res) =>
        res.zoneId === zoneId &&
        res.date === date &&
        res.timeSlot === timeSlot,
    )
    .reduce((sum, res) => sum + res.partySize, 0);
  return Math.max(0, zone.capacity - booked);
}

export interface ReservationInput {
  guestName: string;
  phone: string;
  email: string;
  date: string;
  timeSlot: string;
  zoneId: SeatingZoneId;
  partySize: number;
  occasionNote: string;
}

export function validateReservationInput(
  input: ReservationInput,
  remainingSeats: number,
): Partial<Record<keyof ReservationInput, string>> {
  const errors: Partial<Record<keyof ReservationInput, string>> = {};
  if (!input.guestName.trim() || input.guestName.trim().length < 2) {
    errors.guestName = 'Please enter the guest name for this table.';
  }

  const digitsOnly = input.phone.replace(/\D/g, '');
  if (digitsOnly.length < 10 || digitsOnly.length > 13) {
    errors.phone = 'Please enter a valid 10-digit Indian mobile number.';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(input.email.trim())) {
    errors.email = 'Please enter a valid email address for table confirmation.';
  }

  if (!input.date) {
    errors.date = 'Please select an evening date.';
  } else {
    const parsed = new Date(`${input.date}T12:00:00`);
    if (Number.isNaN(parsed.getTime()) || parsed.getDay() === 1) {
      errors.date = 'Our dining room is closed on Mondays. Choose Tue–Sun.';
    }
  }

  if (!SERVICE_TIME_SLOTS.includes(input.timeSlot)) {
    errors.timeSlot = 'Please pick an available evening seating time.';
  }

  if (
    !Number.isInteger(input.partySize) ||
    input.partySize < 1 ||
    input.partySize > 12
  ) {
    errors.partySize = 'Online reservations accept parties of 1 to 12 guests.';
  } else if (input.partySize > remainingSeats) {
    errors.partySize =
      remainingSeats === 0
        ? 'This zone and seating time is fully reserved.'
        : `Only ${remainingSeats} seats remain in this zone for the chosen seating.`;
  }

  return errors;
}

export function generateReservationCode(seed = Date.now()): string {
  const suffix = String((seed % 9000) + 1000);
  return `AH-RES-${suffix}`;
}

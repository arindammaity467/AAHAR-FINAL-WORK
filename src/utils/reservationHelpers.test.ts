import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateReservationCode,
  getRemainingZoneSeats,
  getUpcomingServiceDates,
  validateReservationInput,
} from './reservationHelpers.ts';
import type { ReservationRecord } from '../types/index.ts';

test('getUpcomingServiceDates returns 7 Tue–Sun dates and excludes Mondays', () => {
  // 2026-11-19 is a Thursday
  const dates = getUpcomingServiceDates(new Date('2026-11-19T12:00:00'), 7);
  assert.equal(dates.length, 7);
  for (const d of dates) {
    const dayOfWeek = new Date(`${d.iso}T12:00:00`).getDay();
    assert.notEqual(dayOfWeek, 1, `Monday date ${d.iso} should be excluded`);
  }
});

test('getRemainingZoneSeats subtracts confirmed bookings per zone, date, and timeSlot', () => {
  const bookings: ReservationRecord[] = [
    {
      id: 'r1',
      reservationCode: 'TB-RES-1104',
      guestName: 'Ananya',
      phone: '9002856984',
      email: 'ananya@example.com',
      date: '2026-11-20',
      dateLabel: 'Fri, Nov 20',
      timeSlot: '7:30 PM',
      zoneId: 'hearth-counter',
      zoneName: "Chef's Hearth Counter",
      partySize: 3,
      occasionNote: '',
      status: 'Confirmed',
      createdAt: '2026-11-19T10:00:00.000Z',
    },
  ];
  assert.equal(
    getRemainingZoneSeats(bookings, 'hearth-counter', '2026-11-20', '7:30 PM'),
    5,
  );
  assert.equal(
    getRemainingZoneSeats(bookings, 'hearth-counter', '2026-11-20', '8:30 PM'),
    8,
  );
});

test('validateReservationInput blocks Mondays, over-capacity bookings, and accepts valid tables', () => {
  // 2026-11-23 is Monday
  const mondayErrors = validateReservationInput(
    {
      guestName: 'Vikram Roy',
      phone: '+91 9002856984',
      email: 'vikram@example.com',
      date: '2026-11-23',
      timeSlot: '7:30 PM',
      zoneId: 'velvet-room',
      partySize: 4,
      occasionNote: 'Anniversary',
    },
    22,
  );
  assert.ok(mondayErrors.date);

  const overCapErrors = validateReservationInput(
    {
      guestName: 'Vikram Roy',
      phone: '+91 9002856984',
      email: 'vikram@example.com',
      date: '2026-11-20',
      timeSlot: '7:30 PM',
      zoneId: 'hearth-counter',
      partySize: 6,
      occasionNote: '',
    },
    4,
  );
  assert.ok(overCapErrors.partySize);

  const valid = validateReservationInput(
    {
      guestName: 'Vikram Roy',
      phone: '+91 9002856984',
      email: 'vikram@example.com',
      date: '2026-11-20',
      timeSlot: '7:30 PM',
      zoneId: 'hearth-counter',
      partySize: 4,
      occasionNote: 'Window counter',
    },
    8,
  );
  assert.deepEqual(valid, {});
});

test('generateReservationCode formats AH-RES-XXXX', () => {
  assert.match(generateReservationCode(42123), /^AH-RES-\d{4}$/);
});

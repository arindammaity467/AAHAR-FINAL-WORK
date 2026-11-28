import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canAccessOrder,
  canManageReservation,
  getReservationsForUser,
} from './accessControl.ts';
import type { ReservationRecord, User } from '../src/types/index.ts';

const guest: Pick<User, 'id' | 'role'> = { id: 'guest-1', role: 'User' };
const otherGuest: Pick<User, 'id' | 'role'> = {
  id: 'guest-2',
  role: 'User',
};
const admin: Pick<User, 'id' | 'role'> = { id: 'admin-1', role: 'Admin' };

test('order tracking is limited to the owning account and administrators', () => {
  assert.equal(canAccessOrder({ userId: guest.id }, guest), true);
  assert.equal(canAccessOrder({ userId: guest.id }, otherGuest), false);
  assert.equal(canAccessOrder({ userId: undefined }, guest), false);
  assert.equal(canAccessOrder({ userId: guest.id }, admin), true);
});

test('reservation access never falls back to matching a guest email', () => {
  const legacyReservation: ReservationRecord = {
    id: 'reservation-1',
    reservationCode: 'AH-RES-1001',
    guestName: 'Guest One',
    phone: '+919000000000',
    userId: undefined,
    email: 'guest@example.com',
    date: '2026-11-28',
    dateLabel: 'Sat, Nov 28',
    timeSlot: '7:30 PM',
    zoneId: 'velvet-room',
    zoneName: 'Emerald Velvet Room',
    partySize: 2,
    occasionNote: '',
    status: 'Confirmed',
    createdAt: '2026-11-27T10:00:00.000Z',
  };

  assert.equal(canManageReservation(legacyReservation, guest), false);
  assert.equal(canManageReservation(legacyReservation, admin), true);
  assert.deepEqual(getReservationsForUser([legacyReservation], guest), []);
});

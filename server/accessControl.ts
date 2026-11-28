import type { OrderRecord, ReservationRecord, User } from '../src/types/index.ts';

type AccountIdentity = Pick<User, 'id' | 'role'>;

export function canAccessOrder(
  order: Pick<OrderRecord, 'userId'>,
  user: AccountIdentity,
): boolean {
  return user.role === 'Admin' || order.userId === user.id;
}

export function getReservationsForUser(
  reservations: ReservationRecord[],
  user: AccountIdentity,
): ReservationRecord[] {
  return reservations.filter((reservation) => reservation.userId === user.id);
}

export function canManageReservation(
  reservation: Pick<ReservationRecord, 'userId'>,
  user: AccountIdentity,
): boolean {
  return user.role === 'Admin' || reservation.userId === user.id;
}

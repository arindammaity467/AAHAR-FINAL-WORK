import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Check, CheckCircle2, Clock, Copy } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useCart } from '../../context/CartContext.tsx';
import type { ReservationRecord, SeatingZoneId } from '../../types/index.ts';
import {
  getRemainingZoneSeats,
  getUpcomingServiceDates,
  SEATING_ZONES,
  SERVICE_TIME_SLOTS,
  validateReservationInput,
  type ReservationInput,
} from '../../utils/reservationHelpers.ts';
import { Input, Textarea } from '../ui/Input.tsx';
import { Button } from '../ui/Button.tsx';

export function TableReservationPanel() {
  const { isAuthenticated } = useAuth();
  // Only sanitized, PII-free availability data is used here to compute
  // remaining seats — never the full guest reservation list. Other guests'
  // names, phone numbers and reservation codes are never shown on this
  // public page; a signed-in guest can view and manage their own bookings
  // from their Account page instead.
  const { reservationAvailability, createReservation } = useCart();
  const serviceDates = useMemo(() => getUpcomingServiceDates(new Date(), 7), []);

  const [form, setForm] = useState<ReservationInput>({
    guestName: '',
    phone: '',
    email: '',
    date: serviceDates[0]?.iso ?? '',
    timeSlot: '7:30 PM',
    zoneId: 'velvet-room',
    partySize: 2,
    occasionNote: '',
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof ReservationInput, string>>
  >({});
  const [confirmedPass, setConfirmedPass] = useState<ReservationRecord | null>(
    null,
  );
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const selectedDateLabel =
    serviceDates.find((d) => d.iso === form.date)?.label ?? form.date;
  const remainingInSelectedZone = getRemainingZoneSeats(
    reservationAvailability,
    form.zoneId,
    form.date,
    form.timeSlot,
  );

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback ignored in restricted frames
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validationErrors = validateReservationInput(
      form,
      remainingInSelectedZone,
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    const created = createReservation({
      ...form,
      dateLabel: selectedDateLabel,
    });
    setConfirmedPass(created);
    setForm((prev) => ({
      ...prev,
      guestName: '',
      phone: '',
      email: '',
      occasionNote: '',
    }));
  };

  return (
    <div className="space-y-6">
      {confirmedPass ? (
        <div className="py-4 space-y-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-7 h-7 text-accent-copper shrink-0 mt-0.5" />
            <div>
              <p className="type-caption font-medium text-accent-mint tabular-nums">
                Table Pass {confirmedPass.reservationCode} · Confirmed
              </p>
              <h3 className="type-heading-2 font-medium text-ink mt-0.5">
                Table Held for {confirmedPass.guestName}
              </h3>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-forest-inset border border-accent-copper/35 grid grid-cols-1 sm:grid-cols-3 gap-4 type-caption">
            <div>
              <p className="text-ink-subtle">Evening &amp; Seating</p>
              <p className="font-medium text-ink mt-0.5 tabular-nums">
                {confirmedPass.dateLabel} · {confirmedPass.timeSlot}
              </p>
            </div>
            <div>
              <p className="text-ink-subtle">Seating Zone</p>
              <p className="font-medium text-accent-rose mt-0.5">
                {confirmedPass.zoneName}
              </p>
            </div>
            <div>
              <p className="text-ink-subtle">Party Size</p>
              <p className="font-medium text-ink mt-0.5 tabular-nums">
                {confirmedPass.partySize}{' '}
                {confirmedPass.partySize === 1 ? 'Guest' : 'Guests'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="gold"
              size="md"
              onClick={() => handleCopyCode(confirmedPass.reservationCode)}
            >
              {copiedCode === confirmedPass.reservationCode ? (
                <>
                  <Check className="w-4 h-4" />
                  Pass Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy Reservation Code
                </>
              )}
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => setConfirmedPass(null)}
            >
              Book Another Table
            </Button>
          </div>

          <p className="type-caption text-ink-subtle">
            Please save your reservation code.{' '}
            {isAuthenticated ? (
              <>
                You can view or release this table anytime from{' '}
                <Link
                  to="/account"
                  className="font-medium text-accent-mint hover:text-ink"
                >
                  My Account
                </Link>
                .
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="font-medium text-accent-mint hover:text-ink"
                >
                  Sign in
                </Link>{' '}
                to manage this reservation from your account, or call the
                kitchen desk at +91 9002856984 to modify or cancel it.
              </>
            )}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <h3 className="type-heading-2 font-medium text-ink">
              Reserve a Table
            </h3>
            <p className="type-caption text-ink-subtle mt-1">
              38 total evening seats across three zones · Tuesday – Sunday (Closed Mondays)
            </p>
          </div>

          {/* Zone Selection with Live Remaining Seats */}
          <div className="space-y-2">
            <span className="type-caption block font-medium text-ink-soft">
              Choose Seating Zone
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {SEATING_ZONES.map((zone) => {
                const active = form.zoneId === zone.id;
                const seatsLeft = getRemainingZoneSeats(
                  reservationAvailability,
                  zone.id,
                  form.date,
                  form.timeSlot,
                );
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        zoneId: zone.id as SeatingZoneId,
                      }))
                    }
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-forest-soft border-accent-copper text-ink'
                        : 'bg-forest-inset border-forest-border text-ink-muted hover:border-accent-copper/60'
                    }`}
                  >
                    <p className="type-caption font-semibold text-accent-rose">
                      {zone.name}
                    </p>
                    <p className="text-[11px] text-accent-mint tabular-nums mt-0.5">
                      {seatsLeft} of {zone.capacity} seats open
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Time Slots */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="res-date"
                className="type-caption flex items-center gap-1.5 font-medium text-ink-soft"
              >
                <Calendar className="w-3.5 h-3.5 text-accent-copper" />
                Service Evening
              </label>
              <select
                id="res-date"
                value={form.date}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, date: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-forest-inset border border-forest-border rounded-lg text-ink focus:outline-none focus:border-accent-copper cursor-pointer"
              >
                {serviceDates.map((d) => (
                  <option key={d.iso} value={d.iso}>
                    {d.label}
                  </option>
                ))}
              </select>
              {errors.date && (
                <p className="type-caption text-red-300">{errors.date}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <span className="type-caption flex items-center gap-1.5 font-medium text-ink-soft">
                <Clock className="w-3.5 h-3.5 text-accent-copper" />
                Seating Time
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SERVICE_TIME_SLOTS.map((slot) => {
                  const active = form.timeSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, timeSlot: slot }))
                      }
                      aria-pressed={active}
                      className={`px-2.5 py-2 text-xs font-medium rounded-md border tabular-nums transition-colors cursor-pointer ${
                        active
                          ? 'bg-accent-copper text-forest-dark border-accent-copper font-semibold'
                          : 'bg-forest-inset text-ink-muted border-forest-border hover:border-accent-copper/60'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              id="res-name"
              label="Guest Full Name"
              placeholder="Arindam Maity"
              value={form.guestName}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, guestName: e.target.value }))
              }
              error={errors.guestName}
            />
            <Input
              id="res-phone"
              label="Mobile Number"
              type="tel"
              placeholder="+91 9002856984"
              value={form.phone}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, phone: e.target.value }))
              }
              error={errors.phone}
            />
            <Input
              id="res-guests"
              label="Party Size"
              type="number"
              min={1}
              max={12}
              value={String(form.partySize)}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  partySize: Math.max(1, Number(e.target.value) || 1),
                }))
              }
              error={errors.partySize}
            />
          </div>

          <Input
            id="res-email"
            label="Confirmation Email"
            type="email"
            placeholder="guest@example.com"
            value={form.email}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, email: e.target.value }))
            }
            error={errors.email}
          />

          <Textarea
            id="res-occasion"
            label="Tasting Notes or Occasion (Optional)"
            rows={2}
            placeholder="Anniversary candle, dietary allergies, or sommelier flight request..."
            value={form.occasionNote}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, occasionNote: e.target.value }))
            }
          />

          <Button type="submit" variant="primary" size="md">
            Confirm Table Reservation
          </Button>
        </form>
      )}
    </div>
  );
}

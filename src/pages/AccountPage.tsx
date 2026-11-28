import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Heart,
  LogOut,
  Plus,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { apiRequest } from '../utils/apiClient.ts';
import { formatPrice } from '../utils/formatters.ts';
import type { ReservationRecord } from '../types/index.ts';
import { Card } from '../components/ui/Card.tsx';
import { Button } from '../components/ui/Button.tsx';
import { LuxuryImage } from '../components/ui/LuxuryImage.tsx';

export function AccountPage() {
  const { user, token, isAuthenticated, isLoading, logout } = useAuth();
  const {
    menuItems,
    savedIds,
    addToCart,
    toggleSaved,
  } = useCart();
  const navigate = useNavigate();
  // This guest's own table reservations, fetched securely by account — never
  // the full cross-guest list (which would leak other guests' PII).
  const [myReservations, setMyReservations] = useState<ReservationRecord[]>([]);

  const loadMyReservations = () => {
    if (!token) return;
    apiRequest<{ reservations: ReservationRecord[] }>('/api/reservations/mine', {
      token,
    })
      .then((res) => {
        if (Array.isArray(res.reservations)) {
          setMyReservations(res.reservations);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (!token) return;
    loadMyReservations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleCancelReservation = async (reservationId: string) => {
    if (!token) return;
    try {
      await apiRequest(
        `/api/reservations/${encodeURIComponent(reservationId)}`,
        { method: 'DELETE', token },
      );
      setMyReservations((prev) => prev.filter((r) => r.id !== reservationId));
    } catch {
      // Ignore; the reservation stays visible if the release failed.
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 bg-forest-dark text-center text-sm text-ink-muted">
        Loading member profile...
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  const savedDishes = menuItems.filter((item) => savedIds.includes(item.id));
  const guestReservations = myReservations;

  return (
    <div className="py-12 lg:py-16 bg-forest-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Member Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-forest-border">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-forest-soft border border-accent-copper/50 flex items-center justify-center text-accent-copper shrink-0">
              <UserIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium tracking-wide text-accent-copper mb-1">
                {user.role === 'Admin'
                  ? 'Executive Staff Member'
                  : 'East Kolkata Dining Member'}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-medium text-ink">
                Welcome, {user.name}
              </h1>
              <p className="text-xs text-ink-subtle mt-1">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link to="/menu">
              <Button variant="secondary" size="sm">
                Explore Menu
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                logout();
                navigate('/', { replace: true });
              }}
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </Button>
          </div>
        </div>

        {/* Orders + Reservations Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-12 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-medium text-ink">
                Table Reservations
              </h2>
              <Link
                to="/about#contact"
                className="text-xs font-medium text-accent-rose hover:text-ink"
              >
                Reserve Table →
              </Link>
            </div>

            {guestReservations.length === 0 ? (
              <Card className="p-8 text-center space-y-3">
                <Calendar className="w-6 h-6 text-accent-copper mx-auto" />
                <p className="text-sm text-ink-muted">
                  No upcoming table reservations linked to {user.email}.
                </p>
                <Link to="/about#contact">
                  <Button variant="secondary" size="sm">
                    Book a Table Pass
                  </Button>
                </Link>
              </Card>
            ) : (
              <div className="space-y-4">
                {guestReservations.map((res) => (
                  <Card key={res.id} className="p-5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-accent-copper tabular-nums">
                          {res.reservationCode} · {res.zoneName}
                        </p>
                        <p className="text-sm font-medium text-ink mt-0.5 tabular-nums">
                          {res.dateLabel} at {res.timeSlot} · {res.partySize}{' '}
                          Guests
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCancelReservation(res.id)}
                        aria-label={`Cancel reservation ${res.reservationCode}`}
                        className="p-1.5 rounded text-ink-subtle hover:text-red-300 hover:bg-forest-tint transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {res.occasionNote && (
                      <p className="text-xs text-ink-muted italic">
                        &ldquo;{res.occasionNote}&rdquo;
                      </p>
                    )}
                  </Card>
                ))}
              </div>
            )}

            {/* Saved Shortlist */}
            <div className="pt-4 space-y-4">
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-accent-copper fill-accent-copper" />
                <h2 className="font-display text-xl font-medium text-ink">
                  Saved Shortlist ({savedDishes.length})
                </h2>
              </div>

              {savedDishes.length === 0 ? (
                <Card className="p-6 text-center text-xs text-ink-subtle">
                  Tap the heart icon on any dish to build your tasting shortlist.
                </Card>
              ) : (
                <div className="space-y-3">
                  {savedDishes.map((dish) => (
                    <Card
                      key={dish.id}
                      className="p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-10 rounded overflow-hidden bg-forest-inset shrink-0">
                          <LuxuryImage
                            src={dish.image}
                            alt={dish.name}
                            fallbackTitle={dish.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <Link
                            to={`/menu/${dish.id}`}
                            className="text-sm font-medium text-ink hover:text-accent-rose truncate block"
                          >
                            {dish.name}
                          </Link>
                          <p className="text-xs text-accent-rose tabular-nums">
                            {formatPrice(dish.price)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => addToCart(dish, 1)}
                          aria-label={`Add ${dish.name} to cart`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded bg-accent-copper text-forest-dark hover:bg-accent-copper-hover cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSaved(dish.id)}
                          aria-label={`Remove ${dish.name} from saved`}
                          className="p-1.5 rounded text-ink-subtle hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

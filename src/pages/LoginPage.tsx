import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { validateLoginInput } from '../utils/authHelpers.ts';
import { Card } from '../components/ui/Card.tsx';
import { Input } from '../components/ui/Input.tsx';
import { Button } from '../components/ui/Button.tsx';

interface LoginLocationState {
  from?: string;
  message?: string;
}

export function LoginPage() {
  const { login, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state ?? null) as LoginLocationState | null;
  // Only honor a redirect back to a guest-facing page; an Admin account
  // always lands in the Admin Console regardless of where it came from.
  const redirectTo = locationState?.from ?? '/account';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={isAdmin ? '/admin' : redirectTo} replace />;
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError(null);
    const validationErrors = validateLoginInput({ email, password });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const signedIn = await login(email.trim(), password);
      navigate(signedIn.role === 'Admin' ? '/admin' : redirectTo, {
        replace: true,
      });
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Unable to sign in right now.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-14 lg:py-20 bg-forest-dark">
      <div className="max-w-lg mx-auto px-4 sm:px-6">
        <Card className="p-7 sm:p-9 space-y-6 border-accent-copper/35 shadow-2xl shadow-black/25">
          <div className="space-y-2 text-center">
            <div className="w-11 h-11 rounded-full bg-forest-soft border border-accent-emerald/55 flex items-center justify-center text-accent-copper mx-auto mb-3">
              <KeyRound className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <p className="text-xs font-medium tracking-wide text-accent-copper">
              ĀAHĀR Guest Dining
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-ink">
              Guest Sign In
            </h1>
            <p className="text-sm text-ink-muted">
              Access your East Kolkata reservations, saved courses, and live
              order tickets.
            </p>
          </div>

          {locationState?.message && (
            <div
              role="status"
              className="px-4 py-3 rounded-md bg-forest-inset border border-accent-emerald/45 text-xs text-ink-muted"
            >
              {locationState.message}
            </div>
          )}

          {serverError && (
            <div
              role="alert"
              className="px-4 py-3 rounded-md bg-red-950 border border-red-400/45 text-xs text-red-300"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="relative">
              <Input
                id="login-email"
                label="Email Address"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                className="pl-10"
              />
              <Mail
                aria-hidden="true"
                className="w-4 h-4 text-ink-subtle absolute left-3.5 top-[34px] pointer-events-none"
              />
            </div>

            <div className="relative">
              <Input
                id="login-password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                className="pl-10 pr-10"
              />
              <Lock
                aria-hidden="true"
                className="w-4 h-4 text-ink-subtle absolute left-3.5 top-[34px] pointer-events-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-[32px] text-ink-subtle hover:text-ink p-1 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting}
                className="w-full"
              >
                {submitting ? 'Signing In...' : 'Sign In to Account'}
              </Button>
            </div>
          </form>

          <div className="pt-4 border-t border-forest-border flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-muted">
            <span>
              New to ĀAHĀR?{' '}
              <Link
                to="/register"
                className="font-semibold text-accent-rose hover:text-ink"
              >
                Create Guest Account
              </Link>
            </span>
            <Link
              to="/admin/login"
              className="font-medium text-accent-rose hover:text-ink"
            >
              Staff &amp; Chef Portal →
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

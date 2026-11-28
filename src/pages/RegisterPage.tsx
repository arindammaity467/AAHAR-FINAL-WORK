import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, User as UserIcon, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { validateRegisterInput } from '../utils/authHelpers.ts';
import { Card } from '../components/ui/Card.tsx';
import { Input } from '../components/ui/Input.tsx';
import { Button } from '../components/ui/Button.tsx';

interface RegisterLocationState {
  from?: string;
  message?: string;
}

export function RegisterPage() {
  const { register, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state ?? null) as RegisterLocationState | null;
  const redirectTo = locationState?.from ?? '/account';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={isAdmin ? '/admin' : redirectTo} replace />;
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError(null);
    const validationErrors = validateRegisterInput({
      name,
      email,
      password,
      confirmPassword,
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password, confirmPassword);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : 'Unable to create guest account.',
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
              <UserPlus className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <p className="text-xs font-medium tracking-wide text-accent-copper">
              East Kolkata Membership
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-ink">
              Create Guest Account
            </h1>
            <p className="text-sm text-ink-muted">
              Save curated tasting courses, track evening orders, and manage
              table passes effortlessly.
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
                id="register-name"
                label="Full Name"
                type="text"
                autoComplete="name"
                placeholder="Arindam Maity"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={errors.name}
                className="pl-10"
              />
              <UserIcon
                aria-hidden="true"
                className="w-4 h-4 text-ink-subtle absolute left-3.5 top-[34px] pointer-events-none"
              />
            </div>

            <div className="relative">
              <Input
                id="register-email"
                label="Email Address"
                type="email"
                autoComplete="email"
                placeholder="guest@example.com"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative">
                <Input
                  id="register-password"
                  label="Password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Min. 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={errors.password}
                  className="pl-10"
                />
                <Lock
                  aria-hidden="true"
                  className="w-4 h-4 text-ink-subtle absolute left-3.5 top-[34px] pointer-events-none"
                />
              </div>

              <div className="relative">
                <Input
                  id="register-confirm"
                  label="Confirm Password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repeat password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  error={errors.confirmPassword}
                  className="pl-10"
                />
                <Lock
                  aria-hidden="true"
                  className="w-4 h-4 text-ink-subtle absolute left-3.5 top-[34px] pointer-events-none"
                />
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting}
                className="w-full"
              >
                {submitting ? 'Creating Account...' : 'Create Guest Account'}
              </Button>
            </div>
          </form>

          <div className="pt-4 border-t border-forest-border flex items-center justify-between text-xs text-ink-muted">
            <span>
              Already a member?{' '}
              <Link
                to="/login"
                className="font-semibold text-accent-rose hover:text-ink"
              >
                Guest Sign In
              </Link>
            </span>
            <Link
              to="/menu"
              className="font-medium text-accent-rose hover:text-ink"
            >
              Browse Menu →
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

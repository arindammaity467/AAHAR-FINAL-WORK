import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { validateLoginInput } from '../utils/authHelpers.ts';
import { Card } from '../components/ui/Card.tsx';
import { Input } from '../components/ui/Input.tsx';
import { Button } from '../components/ui/Button.tsx';

export function AdminLoginPage() {
  const { adminLogin, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && isAdmin) {
    return <Navigate to="/admin" replace />;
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
      await adminLogin(email.trim(), password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : 'Unable to verify staff credentials.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-14 lg:py-20 bg-forest-dark">
      <div className="max-w-lg mx-auto px-4 sm:px-6">
        <Card className="p-7 sm:p-9 space-y-6 border-accent-copper/45 bg-forest shadow-2xl shadow-black/25">
          <div className="space-y-2 text-center">
            <div className="w-11 h-11 rounded-full bg-forest-tint border border-accent-copper/60 flex items-center justify-center text-accent-copper mx-auto mb-3">
              <ShieldCheck className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <p className="text-xs font-medium tracking-wide text-accent-copper">
              Executive Hospitality Operations
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-ink">
              Staff Portal Sign In
            </h1>
            <p className="text-sm text-ink-muted">
              Authorized entry for Executive Chef, Maitre d&apos;, and Catalog
              Administrators.
            </p>
          </div>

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
                id="admin-email"
                label="Staff Email"
                type="email"
                autoComplete="email"
                placeholder="staff@example.com"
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
                id="admin-password"
                label="Staff Password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter staff password"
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

            <div className="pt-2">
              <Button
                type="submit"
                variant="gold"
                size="lg"
                disabled={submitting}
                className="w-full"
              >
                {submitting ? 'Verifying Credentials...' : 'Enter Operations Console'}
              </Button>
            </div>
          </form>

          <div className="pt-4 border-t border-forest-border flex items-center justify-between text-xs text-ink-muted">
            <Link
              to="/login"
              className="font-medium text-accent-rose hover:text-ink"
            >
              ← Guest Sign In
            </Link>
            <Link
              to="/"
              className="font-medium text-ink-muted hover:text-accent-rose"
            >
              Return to Storefront
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

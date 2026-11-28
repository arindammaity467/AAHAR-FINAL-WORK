import type { ReactNode } from 'react';
import { LayoutDashboard } from 'lucide-react';
import { Link } from 'react-router-dom';

interface AdminLayoutProps {
  children: ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <div className="min-h-screen bg-forest-dark text-ink">
      <header className="sticky top-0 z-30 border-b border-forest-border bg-forest-dark/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-3 sm:px-6 lg:px-8">
          <Link
            to="/admin"
            className="inline-flex min-w-0 items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-copper"
            aria-label="Aahar admin dashboard"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent-copper/30 bg-forest-soft font-display text-xl text-accent-copper shadow-sm">
              A
            </span>
            <span className="min-w-0">
              <span className="block font-display text-lg font-semibold leading-tight text-ink">
                Aahar
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-subtle">
                Admin console
              </span>
            </span>
          </Link>

          <nav aria-label="Admin dashboard navigation">
            <Link
              to="/admin"
              aria-current="page"
              className="inline-flex items-center gap-2 rounded-lg border border-accent-copper/25 bg-forest-soft px-3.5 py-2 text-sm font-medium text-accent-copper transition-colors hover:border-accent-copper/50 hover:bg-forest-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-copper"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
          </nav>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}

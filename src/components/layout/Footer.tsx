import { Link } from 'react-router-dom';
import { Instagram, Linkedin } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

export function Footer() {
  const { isAuthenticated, isAdmin } = useAuth();
  return (
    <footer className="bg-gradient-to-b from-obsidian to-forest-dark text-ink border-t border-accent-copper/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-ink/12">
          <div className="md:col-span-5 space-y-4">
            <Link
              to="/"
              className="inline-block font-display text-2xl font-medium tracking-[0.16em] text-ink uppercase"
              aria-label="AAHAR Home"
            >
              <span className="text-accent-copper">Ā</span>AH<span className="text-accent-copper">Ā</span>R
            </Link>
            <p className="text-sm text-ink-muted/85 leading-relaxed max-w-sm">
              Seasonal European and modern hearth cuisine crafted daily from
              line-caught seafood, dry-aged heritage cuts, and cellar-curated
              botanical pairings.
            </p>
            <p className="font-editorial italic text-base text-accent-copper">
              East Kolkata Township Dining Room &amp; Hearth Kitchen
            </p>

            {/* Social Connections */}
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <a
                href="https://www.instagram.com/sherlock_ari?lqvp=MXJlMzRjMGs4ZndhcA=="
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow AAHAR on Instagram"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-forest-border bg-forest-inset text-xs font-medium text-ink-muted hover:text-ink hover:border-accent-copper hover:bg-forest transition-all cursor-pointer"
              >
                <Instagram className="w-3.5 h-3.5 text-accent-copper" />
                <span>Instagram</span>
              </a>
              <a
                href="https://www.linkedin.com/in/arindam-maity-467-"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Connect with Arindam Maity on LinkedIn"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-forest-border bg-forest-inset text-xs font-medium text-ink-muted hover:text-ink hover:border-accent-copper hover:bg-forest transition-all cursor-pointer"
              >
                <Linkedin className="w-3.5 h-3.5 text-accent-copper" />
                <span>LinkedIn</span>
              </a>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h2 className="type-caption font-medium text-accent-copper">
              Dining Room
            </h2>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              <li>
                <Link to="/" className="hover:text-accent-rose transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/menu"
                  className="hover:text-accent-rose transition-colors"
                >
                  Explore Menu
                </Link>
              </li>
              <li>
                <Link
                  to="/order"
                  className="hover:text-accent-rose transition-colors"
                >
                  Order Online
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="hover:text-accent-rose transition-colors"
                >
                  Our Heritage
                </Link>
              </li>
              <li>
                <Link
                  to="/about#contact"
                  className="hover:text-accent-rose transition-colors"
                >
                  Private Dining
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h2 className="type-caption font-medium text-accent-copper">
              Guest Access
            </h2>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              {isAuthenticated ? (
                <>
                  <li>
                    <Link
                      to="/account"
                      className="hover:text-accent-rose transition-colors"
                    >
                      Member Account
                    </Link>
                  </li>
                  <li>
                    <Link
                      to={isAdmin ? '/admin' : '/admin/login'}
                      className="hover:text-accent-rose transition-colors"
                    >
                      {isAdmin ? 'Admin Console' : 'Staff Portal'}
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link
                      to="/login"
                      className="hover:text-accent-rose transition-colors"
                    >
                      Guest Sign In
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/register"
                      className="hover:text-accent-rose transition-colors"
                    >
                      Create Account
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/admin/login"
                      className="hover:text-accent-rose transition-colors"
                    >
                      Staff Portal
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h2 className="type-caption font-medium text-accent-copper">
              Hours &amp; Location
            </h2>
            <div className="space-y-2 text-sm text-ink-muted/85 leading-relaxed">
              <p>
                307, R.R. Plot Housing Society, Sector H, East Kolkata Township,
                Kolkata, West Bengal 700107, India
              </p>
              <p className="tabular-nums">Tue – Sun · 5:30 PM – 11:00 PM</p>
              <p>
                <a
                  href="tel:+919002856984"
                  className="tabular-nums hover:text-accent-rose transition-colors"
                >
                  +91 9002856984
                </a>
              </p>
              <p>
                <a
                  href="mailto:maityarindam467@gmail.com"
                  className="hover:text-accent-rose transition-colors"
                >
                  maityarindam467@gmail.com
                </a>
              </p>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 type-caption text-ink-subtle">
          <p className="tabular-nums">
            &copy; {new Date().getFullYear()} AAHAR Hospitality Group. All
            rights reserved.
          </p>
          <p>Kolkata Fine Dining &amp; Hospitality Operations</p>
        </div>
      </div>
    </footer>
  );
}

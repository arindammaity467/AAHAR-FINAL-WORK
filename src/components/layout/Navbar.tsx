import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { LogOut, Menu, ShoppingBag, User as UserIcon, X } from 'lucide-react';
import { Button } from '../ui/Button.tsx';
import { useCart } from '../../context/CartContext.tsx';
import { useAuth } from '../../context/AuthContext.tsx';

const GUEST_NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Explore Menu', to: '/menu' },
  { label: 'Order', to: '/order' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/about#contact' },
] as const;

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { totals, openDrawer } = useCart();
  const { isAuthenticated, user, logout } = useAuth();
  const navLinks = GUEST_NAV_LINKS;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/', { replace: true });
  };

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isNavActive = (to: string): boolean => {
    if (to === '/about#contact') {
      return location.pathname === '/about' && location.hash === '#contact';
    }
    if (to === '/about') {
      return location.pathname === '/about' && location.hash !== '#contact';
    }
    if (to === '/menu') {
      return location.pathname.startsWith('/menu');
    }
    return location.pathname === to;
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 border-b ${
        scrolled
          ? 'bg-obsidian/96 backdrop-blur-lg border-forest-border shadow-lg shadow-black/25'
          : 'bg-forest-inset/90 backdrop-blur-md border-forest-border'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="group inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-copper"
          aria-label="AAHAR Home"
        >
          <span className="font-display text-2xl sm:text-[1.7rem] font-medium tracking-[0.16em] text-ink uppercase transition-colors group-hover:text-accent-rose">
            <span className="text-accent-copper">Ā</span>AH<span className="text-accent-copper">Ā</span>R
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navLinks.map((item) => {
            const active = isNavActive(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`group relative py-1 whitespace-nowrap shrink-0 transition-colors duration-200 ${
                  active
                    ? 'text-accent-rose font-semibold'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
                {active ? (
                  <motion.span
                    layoutId="nav-active-line"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-accent-copper"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-0.5 h-px bg-accent-copper origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  />
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3 shrink-0">
          <motion.button
            key={`cart-btn-${totals.itemCount}`}
            type="button"
            initial={totals.itemCount > 0 ? { scale: 0.94 } : false}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 26 }}
            onClick={openDrawer}
            aria-label={`Open order cart (${totals.itemCount} items)`}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              totals.itemCount > 0
                ? 'text-ink border-accent-copper/60 bg-forest-soft hover:bg-forest-tint'
                : 'text-ink border-forest-border bg-forest hover:bg-forest-tint hover:border-accent-copper/60'
            }`}
          >
            <ShoppingBag className="w-4 h-4 text-accent-copper" strokeWidth={1.75} />
            <span className="tabular-nums">
              Cart{totals.itemCount > 0 ? ` (${totals.itemCount})` : ''}
            </span>
          </motion.button>

          <span className="w-px h-4 bg-forest-border" aria-hidden="true" />

          {isAuthenticated && user ? (
            <>
              <Link to="/account" className="shrink-0">
                <Button variant="secondary" size="sm">
                  <UserIcon className="w-3.5 h-3.5 text-accent-copper" />
                  {user.name.split(' ')[0]}
                </Button>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-accent-rose transition-colors whitespace-nowrap shrink-0 px-2 py-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-ink-muted hover:text-accent-rose transition-colors whitespace-nowrap shrink-0 px-2 py-1"
              >
                Login
              </Link>
              <Link to="/register" className="shrink-0">
                <Button variant="primary" size="sm">
                  Register
                </Button>
              </Link>
            </>
          )}
        </div>

        <div className="md:hidden flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Open order cart (${totals.itemCount} items)`}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-ink border border-forest-border bg-forest rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-accent-copper" />
            <span className="tabular-nums">Cart ({totals.itemCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={
              mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-ink hover:bg-forest-tint transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-forest-inset border-b border-forest-border px-4 py-5 space-y-4">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navLinks.map((item) => {
              const active = isNavActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-forest-tint text-accent-rose font-semibold'
                      : 'text-ink-muted hover:bg-forest-soft hover:text-ink'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-forest-border flex items-center gap-3">
            {isAuthenticated && user ? (
              <>
                <Link
                  to="/account"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1"
                >
                  <Button variant="secondary" size="md" className="w-full">
                    My Account
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="md"
                  onClick={handleLogout}
                  className="flex-1"
                >
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1"
                >
                  <Button variant="secondary" size="md" className="w-full">
                    Login
                  </Button>
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1"
                >
                  <Button variant="primary" size="md" className="w-full">
                    Register
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

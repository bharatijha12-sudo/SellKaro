import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Heart,
  ShieldCheck,
  Menu,
  X,
  UserCircle2,
  LogOut,
  LayoutDashboard,
} from 'lucide-react';
import logoUrl from '../../assets/logo.svg';
import { useAppContext } from '../../app/providers';
import { Badge } from '../ui/Badge';
import { ThemeSelector } from '../ui/ThemeSelector';

export function Header() {
  const {
    user,
    signOut,
    cart,
    wishlistIds,
    announcementDismissed,
    dismissAnnouncement,
  } = useAppContext();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'freelancer'
      ? '/freelancer'
      : user?.role === 'seller'
      ? '/seller'
      : '/buyer';

  const handleLogout = () => {
    signOut();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--sk-border-subtle)] bg-[var(--sk-header-bg)] backdrop-blur-md">
      {/* 1. Dismissible Announcement Strip */}
      {!announcementDismissed && (
        <div className="relative flex items-center justify-center gap-2 bg-[var(--sk-bg-dark)] px-10 py-1.5 text-center text-[11px] text-[var(--sk-text-inverse)]">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--sk-bg-secondary)]" aria-hidden="true" />
          <p className="truncate">
            <span className="font-semibold text-[var(--sk-bg-secondary)]">
              EVIDENCE-BACKED MARKETPLACE
            </span>{' '}
            — Quality-checked electronics &amp; verified freelancers ·{' '}
            <Link to="/verify/SK-R-9042" className="underline hover:text-[var(--sk-bg-secondary)]">
              Verify Report Hash →
            </Link>
          </p>
          <button
            type="button"
            onClick={dismissAnnouncement}
            aria-label="Dismiss announcement"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 2. Primary Sticky Navbar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-5">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <img src={logoUrl} alt="SellKaro" className="h-8 w-8" />
            <div className="leading-none">
              <span className="font-display text-lg font-extrabold tracking-tight text-[var(--sk-text-primary)]">
                SellKaro
              </span>
              <span className="hidden xl:block text-[10px] font-medium text-[var(--sk-text-muted)]">
                Evidence &amp; Services
              </span>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
            {[
              { to: '/', label: 'Home', end: true },
              { to: '/explore', label: 'Buy Products', end: false },
              { to: '/sell', label: 'Sell Products', end: false },
              { to: '/services', label: 'Freelance Services', end: false },
              { to: '/how-it-works', label: 'How It Works', end: false },
              { to: '/trust', label: 'Trust & Verification', end: false },
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-[var(--sk-bg-brand-soft)] text-[var(--sk-text-brand)]'
                      : 'text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)] hover:text-[var(--sk-text-primary)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Right Controls: Theme Selector, Wishlist, Cart, Auth / Dashboard */}
        <div className="hidden md:flex items-center gap-2">
          <ThemeSelector />

          <Link
            to="/wishlist"
            aria-label="Wishlist"
            title="Wishlist"
            className="relative rounded-full p-2 text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)] hover:text-[var(--sk-text-primary)]"
          >
            <Heart className="h-4 w-4" />
            {wishlistIds.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--sk-bg-dark)] text-[10px] font-semibold text-white">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            aria-label="Cart"
            title="Shopping Cart"
            className="relative rounded-full p-2 text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)] hover:text-[var(--sk-text-primary)]"
          >
            <ShoppingBag className="h-4 w-4" />
            {cart.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--sk-bg-brand)] text-[10px] font-semibold text-white">
                {cart.length}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-2 border-l border-[var(--sk-border-subtle)] pl-2.5">
              <Link
                to="/profile"
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] px-2.5 text-xs font-semibold text-[var(--sk-text-primary)] hover:bg-[var(--sk-bg-subtle)]"
                title="View Profile"
              >
                <UserCircle2 className="h-4 w-4 text-[var(--sk-text-brand)]" />
                <span className="max-w-[90px] truncate">{user.name.split(' ')[0]}</span>
                <span className="rounded-full bg-[var(--sk-bg-brand-soft)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--sk-text-brand)]">
                  {user.role}
                </span>
              </Link>
              <Link
                to={dashboardPath}
                className="inline-flex h-8 items-center gap-1 rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-brand)] px-3 text-xs font-semibold text-[var(--sk-text-inverse)] transition-colors hover:bg-[var(--sk-bg-brand-hover)]"
              >
                <LayoutDashboard className="h-3.5 w-3.5" /> Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Logout"
                title="Logout"
                className="rounded-full p-2 text-[var(--sk-text-muted)] transition-colors hover:bg-[var(--sk-danger-soft)] hover:text-[var(--sk-danger)]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 border-l border-[var(--sk-border-subtle)] pl-2.5">
              <Link
                to="/login"
                className="inline-flex h-8 items-center rounded-[var(--sk-radius-md)] border border-[var(--sk-border-strong)] bg-[var(--sk-bg-surface)] px-3 text-xs font-semibold text-[var(--sk-text-primary)] transition-colors hover:bg-[var(--sk-bg-subtle)]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex h-8 items-center rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-brand)] px-3.5 text-xs font-semibold text-[var(--sk-text-inverse)] transition-colors hover:bg-[var(--sk-bg-brand-hover)]"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Header Controls */}
        <div className="flex items-center gap-1.5 md:hidden">
          <ThemeSelector compact />
          <Link to="/cart" aria-label="Cart" className="relative rounded-full p-2 text-[var(--sk-text-secondary)]">
            <ShoppingBag className="h-4 w-4" />
            {cart.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--sk-bg-brand)] text-[10px] font-semibold text-white">
                {cart.length}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="rounded-md p-2 text-[var(--sk-text-primary)] hover:bg-[var(--sk-bg-subtle)]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2 text-sm font-medium">
            <Link to="/" onClick={() => setMobileOpen(false)} className="py-1.5">
              Home
            </Link>
            <Link to="/explore" onClick={() => setMobileOpen(false)} className="py-1.5">
              Buy Products
            </Link>
            <Link to="/sell" onClick={() => setMobileOpen(false)} className="py-1.5 font-semibold text-[var(--sk-text-brand)]">
              Sell Products
            </Link>
            <Link to="/services" onClick={() => setMobileOpen(false)} className="py-1.5">
              Freelance Services
            </Link>
            <Link to="/how-it-works" onClick={() => setMobileOpen(false)} className="py-1.5">
              How It Works
            </Link>
            <Link to="/trust" onClick={() => setMobileOpen(false)} className="flex items-center gap-1.5 py-1.5">
              <ShieldCheck className="h-4 w-4 text-[var(--sk-trust)]" /> Trust &amp; Verification
            </Link>
            <Link to="/wishlist" onClick={() => setMobileOpen(false)} className="flex items-center justify-between py-1.5">
              <span>Wishlist</span>
              <Badge tone="neutral">{wishlistIds.length}</Badge>
            </Link>

            {user ? (
              <div className="mt-2 space-y-2 border-t border-[var(--sk-border-subtle)] pt-3">
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="block py-1 text-xs font-semibold text-[var(--sk-text-secondary)]"
                >
                  Signed in as {user.name} ({user.role.toUpperCase()}) · Profile
                </Link>
                <div className="flex gap-2">
                  <Link
                    to={dashboardPath}
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-brand)] py-2 text-center text-xs font-semibold text-white"
                  >
                    Open Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-[var(--sk-radius-md)] border border-[var(--sk-danger)]/30 px-4 py-2 text-xs font-semibold text-[var(--sk-danger)]"
                  >
                    Logout
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-2 flex gap-2 border-t border-[var(--sk-border-subtle)] pt-3">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-[var(--sk-radius-md)] border border-[var(--sk-border-strong)] py-2 text-center text-xs font-semibold"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-brand)] py-2 text-center text-xs font-semibold text-white"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

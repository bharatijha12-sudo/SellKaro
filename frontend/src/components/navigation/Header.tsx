import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  Heart,
  ShieldCheck,
  Menu,
  X,
  UserCircle2,
  PlusCircle,
} from 'lucide-react';
import logoUrl from '../../assets/logo.svg';
import { useAppContext } from '../../app/providers';
import { Badge } from '../ui/Badge';

export function Header() {
  const { user, signInDemo, signOut, cart, wishlistIds } = useAppContext();
  const [searchText, setSearchText] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(searchText.trim())}`);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)]/95 backdrop-blur-sm">
      <div className="bg-[var(--sk-bg-dark)] px-4 py-1.5 text-center text-[11px] text-[var(--sk-text-inverse)]">
        <span className="font-semibold text-emerald-400">DEMO SANDBOX</span> — Evidence-backed
        products &amp; online services. Simulated OTP, KYC &amp; Polygon testnet proofs.
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-5">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <img src={logoUrl} alt="SellKaro" className="h-8 w-8" />
            <span className="font-display text-lg font-bold tracking-tight text-[var(--sk-text-primary)]">
              SellKaro
            </span>
          </Link>

          <nav aria-label="Primary marketplace modes" className="hidden md:flex items-center gap-1 rounded-full bg-[var(--sk-bg-subtle)] p-1">
            <NavLink
              to="/search?kind=product"
              className={({ isActive }) =>
                `rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--sk-bg-surface)] text-[var(--sk-text-primary)] shadow-sm'
                    : 'text-[var(--sk-text-secondary)] hover:text-[var(--sk-text-primary)]'
                }`
              }
            >
              Second-Hand Products
            </NavLink>
            <NavLink
              to="/search?kind=service"
              className={({ isActive }) =>
                `rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--sk-bg-surface)] text-[var(--sk-text-primary)] shadow-sm'
                    : 'text-[var(--sk-text-secondary)] hover:text-[var(--sk-text-primary)]'
                }`
              }
            >
              Online Services
            </NavLink>
          </nav>
        </div>

        <form onSubmit={handleSearch} className="hidden lg:flex flex-1 max-w-md items-center">
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sk-text-muted)]" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search iPhone, MacBook, React audit, UI/UX..."
              aria-label="Search marketplace listings"
              className="h-9 w-full rounded-full border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-subtle)] pl-9 pr-4 text-xs text-[var(--sk-text-primary)] placeholder:text-[var(--sk-text-muted)] focus:border-[var(--sk-border-focus)] focus:bg-[var(--sk-bg-surface)] focus:outline-none"
            />
          </div>
        </form>

        <div className="hidden md:flex items-center gap-3">
          <Link
            to="/verify/SK-R-9042"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sk-text-secondary)] hover:text-[var(--sk-text-primary)]"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--sk-trust)]" />
            Verify QR
          </Link>

          <Link
            to="/seller/new"
            className="inline-flex items-center gap-1 rounded-[var(--sk-radius-md)] border border-[var(--sk-border-strong)] px-2.5 py-1.5 text-xs font-semibold text-[var(--sk-text-primary)] hover:bg-[var(--sk-bg-subtle)]"
          >
            <PlusCircle className="h-3.5 w-3.5 text-[var(--sk-text-brand)]" />
            Create Listing
          </Link>

          <Link
            to="/buyer?tab=wishlist"
            aria-label="Wishlist"
            className="relative rounded-full p-2 text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)]"
          >
            <Heart className="h-4 w-4" />
            {wishlistIds.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--sk-bg-dark)] text-[10px] font-semibold text-white">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <Link
            to="/checkout"
            aria-label="Checkout bag"
            className="relative rounded-full p-2 text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)]"
          >
            <ShoppingBag className="h-4 w-4" />
            {cart.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--sk-trust)] text-[10px] font-semibold text-white">
                {cart.length}
              </span>
            )}
          </Link>

          {/* Role switcher for rapid demo walkthroughs */}
          <div className="flex items-center gap-1.5 border-l border-[var(--sk-border-subtle)] pl-3">
            <label htmlFor="demo-role-select" className="sr-only">
              Switch Demo Role
            </label>
            <select
              id="demo-role-select"
              value={user?.role ?? 'guest'}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'guest') signOut();
                else signInDemo(val as 'buyer' | 'seller' | 'admin');
              }}
              className="h-8 rounded-[var(--sk-radius-sm)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-subtle)] px-2 text-xs font-medium text-[var(--sk-text-primary)]"
            >
              <option value="buyer">Buyer (Demo)</option>
              <option value="seller">Seller / Freelancer</option>
              <option value="admin">Admin Reviewer</option>
              <option value="guest">Signed Out</option>
            </select>
            {user ? (
              <Link
                to={
                  user.role === 'admin'
                    ? '/admin'
                    : user.role === 'seller'
                    ? '/seller'
                    : '/buyer'
                }
                className="inline-flex items-center gap-1 rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-brand)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--sk-bg-brand-hover)]"
              >
                <UserCircle2 className="h-3.5 w-3.5" />
                Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-brand)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--sk-bg-brand-hover)]"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="rounded-md p-2 text-[var(--sk-text-primary)] md:hidden hover:bg-[var(--sk-bg-subtle)]"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] px-4 py-4 md:hidden">
          <form onSubmit={handleSearch} className="mb-3">
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search products or online services..."
              className="h-10 w-full rounded-[var(--sk-radius-md)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-subtle)] px-3 text-sm"
            />
          </form>
          <div className="flex flex-col gap-2 text-sm font-medium">
            <Link to="/search?kind=product" onClick={() => setMobileOpen(false)} className="py-1.5">
              Second-Hand Products
            </Link>
            <Link to="/search?kind=service" onClick={() => setMobileOpen(false)} className="py-1.5">
              Online Services
            </Link>
            <Link to="/verify/SK-R-9042" onClick={() => setMobileOpen(false)} className="py-1.5">
              QR &amp; Hash Verification
            </Link>
            <Link to="/buyer" onClick={() => setMobileOpen(false)} className="py-1.5">
              Buyer Dashboard &amp; Wishlist ({wishlistIds.length})
            </Link>
            <Link to="/seller" onClick={() => setMobileOpen(false)} className="py-1.5">
              Seller &amp; Freelancer Hub
            </Link>
            <Link to="/admin" onClick={() => setMobileOpen(false)} className="py-1.5">
              Admin Reviewer Console
            </Link>
            <Link to="/checkout" onClick={() => setMobileOpen(false)} className="py-1.5 flex items-center justify-between">
              <span>Checkout Bag</span>
              <Badge tone="brand">{cart.length}</Badge>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

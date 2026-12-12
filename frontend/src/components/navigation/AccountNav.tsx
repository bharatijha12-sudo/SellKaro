import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  ShieldCheck,
  ShoppingBag,
  AlertTriangle,
  Gavel,
  UserCircle2,
  Heart,
  Briefcase,
  Search,
} from 'lucide-react';
import { UserRole } from '../../types/auth';

export function AccountNav({ role }: { role: UserRole }) {
  const links =
    role === 'seller'
      ? [
          { to: '/seller', label: 'Seller Dashboard', icon: LayoutDashboard },
          { to: '/sell', label: 'Add Product', icon: PlusCircle },
          { to: '/quickcheck/SK-P-1042', label: 'AI QuickCheck', icon: ShieldCheck },
          { to: '/profile', label: 'Profile & KYC', icon: UserCircle2 },
          { to: '/disputes', label: 'Disputes', icon: AlertTriangle },
        ]
      : role === 'freelancer'
      ? [
          { to: '/freelancer', label: 'Freelancer Dashboard', icon: LayoutDashboard },
          { to: '/services', label: 'Explore Services', icon: Briefcase },
          { to: '/profile', label: 'Profile & Verification', icon: UserCircle2 },
          { to: '/disputes', label: 'Disputes', icon: AlertTriangle },
        ]
      : role === 'admin'
      ? [
          { to: '/admin', label: 'Admin Queue', icon: Gavel },
          { to: '/disputes', label: 'Dispute Cases', icon: AlertTriangle },
          { to: '/verify/SK-R-9042', label: 'Hash Verifier', icon: ShieldCheck },
          { to: '/profile', label: 'Reviewer Profile', icon: UserCircle2 },
        ]
      : [
          { to: '/buyer', label: 'Buyer Dashboard', icon: LayoutDashboard },
          { to: '/explore', label: 'Explore Marketplace', icon: Search },
          { to: '/wishlist', label: 'Wishlist', icon: Heart },
          { to: '/cart', label: 'Cart & Checkout', icon: ShoppingBag },
          { to: '/profile', label: 'Profile & Verification', icon: UserCircle2 },
          { to: '/disputes', label: 'Disputes', icon: AlertTriangle },
        ];

  return (
    <nav aria-label="Account navigation" className="flex flex-wrap gap-2">
      {links.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end
            className={({ isActive }) =>
              `inline-flex items-center gap-2 rounded-[var(--sk-radius-md)] border px-3.5 py-2 text-xs font-medium transition-colors ${
                isActive
                  ? 'border-[var(--sk-bg-brand)] bg-[var(--sk-bg-brand-soft)] text-[var(--sk-text-brand)]'
                  : 'border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)]'
              }`
            }
          >
            <Icon className="h-3.5 w-3.5" />
            {item.label}
          </NavLink>
        );
      })}
    </nav>
  );
}

import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  ShieldCheck,
  ShoppingBag,
  AlertTriangle,
  Gavel,
} from 'lucide-react';
import { UserRole } from '../../types/auth';

export function AccountNav({ role }: { role: UserRole }) {
  const links =
    role === 'seller'
      ? [
          { to: '/seller', label: 'Seller & Service Hub', icon: LayoutDashboard },
          { to: '/seller/new', label: 'Create Listing / Service', icon: PlusCircle },
          { to: '/quickcheck/SK-P-1042', label: 'QuickCheck Status', icon: ShieldCheck },
          { to: '/disputes', label: 'Disputes', icon: AlertTriangle },
        ]
      : role === 'admin'
      ? [
          { to: '/admin', label: 'Reviewer Queue', icon: Gavel },
          { to: '/disputes', label: 'Dispute Cases', icon: AlertTriangle },
          { to: '/verify/SK-R-9042', label: 'Hash Verifier', icon: ShieldCheck },
        ]
      : [
          { to: '/buyer', label: 'Buyer Dashboard', icon: LayoutDashboard },
          { to: '/checkout', label: 'Checkout Bag', icon: ShoppingBag },
          { to: '/orders/SK-ORD-4401', label: 'Order Tracking', icon: ShieldCheck },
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

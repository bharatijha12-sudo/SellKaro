import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, ShieldCheck, Cpu, PackageCheck, Briefcase } from 'lucide-react';
import { SellerLayout } from '../layouts/SellerLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAppContext } from '../app/providers';
import { formatInr } from '../lib/formatters';
import { listingService } from '../services/listingService';
import { orderService } from '../services/orderService';
import { MarketplaceListing } from '../types/product';
import { Order } from '../types/order';

export function SellerDashboardPage() {
  const { user } = useAppContext();
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    void listingService.getAllListings().then((all) => {
      if (user?.role === 'seller') {
        const own = all.filter((i) =>
          i.kind === 'product' ? i.sellerId === user.id : i.freelancerId === user.id
        );
        setListings(own.length > 0 ? own : all.slice(0, 4));
      } else {
        setListings(all.slice(0, 4));
      }
    });
    void orderService.getOrders().then(setOrders);
  }, [user]);

  const productCount = listings.filter((l) => l.kind === 'product').length;
  const serviceCount = listings.filter((l) => l.kind === 'service').length;

  return (
    <SellerLayout>
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--sk-border-subtle)] pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold">Seller &amp; Freelancer Hub</h1>
            <Badge tone={user?.credential.status === 'Active' ? 'trust' : 'warn'}>
              <ShieldCheck className="h-3 w-3" /> Credential {user?.credential.status ?? 'Active'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
            Manage second-hand hardware inventory, online service packages, QuickCheck runs, and
            demo payouts.
          </p>
        </div>

        <Link to="/seller/new">
          <Button>
            <PlusCircle className="h-4 w-4" /> New Listing / Service
          </Button>
        </Link>
      </div>

      {/* Summary Metrics (explicitly scoped to demo inventory) */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
          <div className="flex items-center justify-between text-xs text-[var(--sk-text-muted)]">
            <span>Active Products</span>
            <PackageCheck className="h-4 w-4 text-[var(--sk-text-brand)]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums">{productCount}</p>
        </div>
        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
          <div className="flex items-center justify-between text-xs text-[var(--sk-text-muted)]">
            <span>Online Services</span>
            <Briefcase className="h-4 w-4 text-[var(--sk-text-brand)]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums">{serviceCount}</p>
        </div>
        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
          <div className="flex items-center justify-between text-xs text-[var(--sk-text-muted)]">
            <span>Sandbox Orders Value (Demo)</span>
            <Cpu className="h-4 w-4 text-[var(--sk-trust)]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums">
            {formatInr(orders.reduce((s, o) => s + o.amountInr, 0))}
          </p>
        </div>
      </div>

      <div className="mt-6">
        <TrustNoticeBanner kind="demo" />
      </div>

      {/* Inventory & Services List */}
      <div className="mt-8 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
        <h2 className="font-display text-lg font-semibold">Your Listings &amp; Verification Status</h2>
        <div className="mt-4 divide-y divide-[var(--sk-border-subtle)]">
          {listings.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-3.5">
                <img
                  src={item.images[0]}
                  alt={item.title}
                  className="h-14 w-16 rounded-[var(--sk-radius-md)] object-cover"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={item.kind === 'product' ? 'neutral' : 'dark'}>
                      {item.kind === 'product' ? 'Product' : 'Service'}
                    </Badge>
                    {item.kind === 'product' && (
                      <Badge
                        tone={
                          item.reportStatus === 'Active'
                            ? 'trust'
                            : item.reportStatus === 'Human Review'
                            ? 'warn'
                            : 'neutral'
                        }
                      >
                        Report: {item.reportStatus}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-semibold">{item.title}</p>
                  <p className="text-xs text-[var(--sk-text-muted)]">
                    {formatInr(item.kind === 'product' ? item.priceInr : item.startingPriceInr)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {item.kind === 'product' && (
                  <Link to={`/quickcheck/${item.id}`}>
                    <Button size="sm" variant="secondary">
                      QuickCheck
                    </Button>
                  </Link>
                )}
                <Link to={item.kind === 'product' ? `/products/${item.id}` : `/services/${item.id}`}>
                  <Button size="sm" variant="ghost">
                    View Listing
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SellerLayout>
  );
}

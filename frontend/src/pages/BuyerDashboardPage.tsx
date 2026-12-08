import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Heart, MapPin, Package, ShieldCheck, AlertTriangle } from 'lucide-react';
import { BuyerLayout } from '../layouts/BuyerLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ProductCard } from '../components/ui/ProductCard';
import { ServiceCard } from '../components/ui/ServiceCard';
import { EmptyState } from '../components/feedback/EmptyState';
import { useAppContext } from '../app/providers';
import { formatDateTime, formatInr } from '../lib/formatters';
import { listingService } from '../services/listingService';
import { orderService } from '../services/orderService';
import { DisputeRecord, Order } from '../types/order';
import { MarketplaceListing } from '../types/product';

export function BuyerDashboardPage() {
  const { user, wishlistIds, addresses } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as 'orders' | 'wishlist' | 'addresses' | 'disputes') || 'orders';
  const [tab, setTab] = useState<'orders' | 'wishlist' | 'addresses' | 'disputes'>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [disputes, setDisputes] = useState<DisputeRecord[]>([]);
  const [savedListings, setSavedListings] = useState<MarketplaceListing[]>([]);

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'orders' || t === 'wishlist' || t === 'addresses' || t === 'disputes') {
      setTab(t);
    }
  }, [searchParams]);

  useEffect(() => {
    void orderService.getOrders().then(setOrders);
    void orderService.getDisputes().then(setDisputes);
    void listingService.getAllListings().then((all) => {
      setSavedListings(all.filter((item) => wishlistIds.includes(item.id)));
    });
  }, [wishlistIds]);

  const switchTab = (next: typeof tab) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  return (
    <BuyerLayout>
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--sk-border-subtle)] pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold">Buyer Dashboard</h1>
            <Badge tone="trust">
              <ShieldCheck className="h-3 w-3" /> {user?.credential.credentialId}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
            Track product deliveries, online service milestones, wishlist items, and disputes.
          </p>
        </div>
        <Link to="/search">
          <Button size="sm">Browse Marketplace</Button>
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { id: 'orders', label: `Orders & Services (${orders.length})`, icon: Package },
          { id: 'wishlist', label: `Wishlist (${savedListings.length})`, icon: Heart },
          { id: 'addresses', label: `Saved Addresses (${addresses.length})`, icon: MapPin },
          { id: 'disputes', label: `Disputes (${disputes.length})`, icon: AlertTriangle },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                tab === t.id
                  ? 'bg-[var(--sk-bg-dark)] text-white'
                  : 'border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] text-[var(--sk-text-secondary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {tab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <EmptyState
                title="No orders yet"
                description="Browse verified electronics or online services to place a demo order."
              />
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.orderId}
                  className="flex flex-col justify-between gap-4 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--sk-text-muted)]">
                        {ord.orderId}
                      </span>
                      <Badge tone={ord.kind === 'product' ? 'neutral' : 'dark'}>
                        {ord.kind === 'product' ? 'Product Order' : 'Online Service'}
                      </Badge>
                      <Badge tone={ord.status === 'Completed' ? 'trust' : 'brand'}>
                        {ord.status}
                      </Badge>
                    </div>
                    <h2 className="mt-2 font-display text-base font-semibold">{ord.listingTitle}</h2>
                    <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
                      Seller/Freelancer: {ord.sellerName} · Placed {formatDateTime(ord.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-display text-lg font-bold tabular-nums">
                      {formatInr(ord.amountInr)}
                    </span>
                    <Link to={`/orders/${ord.orderId}`}>
                      <Button size="sm" variant="secondary">
                        Track &amp; OTP
                      </Button>
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'wishlist' &&
          (savedListings.length === 0 ? (
            <EmptyState
              title="Your wishlist is empty"
              description="Save second-hand products or online services to compare evidence and packages."
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {savedListings.map((item) =>
                item.kind === 'product' ? (
                  <ProductCard key={item.id} product={item} />
                ) : (
                  <ServiceCard key={item.id} service={item} />
                )
              )}
            </div>
          ))}

        {tab === 'addresses' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold">{addr.label}</h3>
                  <Badge tone={addr.serviceable ? 'trust' : 'warn'}>
                    PIN {addr.pinCode} · {addr.serviceable ? 'Serviceable' : 'Unchecked'}
                  </Badge>
                </div>
                <p className="mt-2 text-xs text-[var(--sk-text-secondary)]">
                  {addr.recipientName} — {addr.line1}, {addr.city}, {addr.state}
                </p>
                <p className="mt-1 font-mono text-[11px] text-[var(--sk-text-muted)]">
                  Map Pin: {addr.lat}, {addr.lng}
                </p>
              </div>
            ))}
          </div>
        )}

        {tab === 'disputes' && (
          <div className="space-y-4">
            {disputes.map((d) => (
              <div
                key={d.disputeId}
                className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[var(--sk-text-muted)]">
                    {d.disputeId} · Order {d.orderId}
                  </span>
                  <Badge tone="warn">{d.status}</Badge>
                </div>
                <h3 className="mt-2 font-display text-base font-semibold">{d.listingTitle}</h3>
                <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">{d.explanation}</p>
                <Link
                  to="/disputes"
                  className="mt-3 inline-block text-xs font-semibold text-[var(--sk-text-brand)] hover:underline"
                >
                  Open Dispute Center →
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </BuyerLayout>
  );
}

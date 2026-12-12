import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  FileCheck2,
  Heart,
  LayoutDashboard,
  MapPin,
  Package,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  UserCircle2,
} from 'lucide-react';
import { BuyerLayout } from '../layouts/BuyerLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ProductCard } from '../components/ui/ProductCard';
import { ServiceCard } from '../components/ui/ServiceCard';
import { ProductQuickViewModal } from '../components/ui/ProductQuickViewModal';
import { EmptyState } from '../components/feedback/EmptyState';
import { useAppContext } from '../app/providers';
import { formatDateTime, formatInr } from '../lib/formatters';
import { listingService } from '../services/listingService';
import { orderService } from '../services/orderService';
import { trustService } from '../services/trustService';
import { DisputeRecord, Order } from '../types/order';
import { MarketplaceListing, ProductListing } from '../types/product';
import { ConditionReport } from '../types/report';

type BuyerTab = 'overview' | 'orders' | 'wishlist' | 'addresses' | 'reports' | 'disputes' | 'verification';

export function BuyerDashboardPage() {
  const { user, wishlistIds, cart, addresses, removeAddress } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as BuyerTab) || 'overview';
  const [tab, setTab] = useState<BuyerTab>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [disputes, setDisputes] = useState<DisputeRecord[]>([]);
  const [reports, setReports] = useState<ConditionReport[]>([]);
  const [savedListings, setSavedListings] = useState<MarketplaceListing[]>([]);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductListing | null>(null);

  useEffect(() => {
    const t = searchParams.get('tab');
    if (
      t === 'overview' ||
      t === 'orders' ||
      t === 'wishlist' ||
      t === 'addresses' ||
      t === 'reports' ||
      t === 'disputes' ||
      t === 'verification'
    ) {
      setTab(t);
    }
  }, [searchParams]);

  useEffect(() => {
    void orderService.getOrders().then(setOrders);
    void orderService.getDisputes().then(setDisputes);
    void trustService.getAllReports().then(setReports);
    void listingService.getAllListings().then((all) => {
      setSavedListings(all.filter((item) => wishlistIds.includes(item.id)));
    });
  }, [wishlistIds]);

  const switchTab = (next: BuyerTab) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  return (
    <BuyerLayout>
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--sk-border-subtle)] pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold">Buyer Dashboard</h1>
            <Badge tone="trust">
              <ShieldCheck className="h-3 w-3" /> {user?.credential.credentialId}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
            Track deliveries &amp; OTP handovers, inspect verification reports, manage addresses,
            and review disputes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/cart">
            <Button size="sm" variant="secondary">
              <ShoppingBag className="h-3.5 w-3.5" /> Cart ({cart.length})
            </Button>
          </Link>
          <Link to="/explore">
            <Button size="sm">Browse Marketplace</Button>
          </Link>
        </div>
      </div>

      {/* Overview Metric Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Active & Past Orders', val: orders.length, icon: Package },
          { label: 'Saved Wishlist', val: savedListings.length, icon: Heart },
          { label: 'Saved PIN Addresses', val: addresses.length, icon: MapPin },
          { label: 'Condition Reports', val: reports.length, icon: FileCheck2 },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-4 shadow-card"
            >
              <div className="flex items-center justify-between text-xs text-[var(--sk-text-muted)]">
                <span>{stat.label}</span>
                <Icon className="h-4 w-4 text-[var(--sk-text-brand)]" />
              </div>
              <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">{stat.val}</p>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          { id: 'orders', label: `Orders & History (${orders.length})`, icon: Package },
          { id: 'wishlist', label: `Wishlist (${savedListings.length})`, icon: Heart },
          { id: 'addresses', label: `Addresses (${addresses.length})`, icon: MapPin },
          { id: 'reports', label: `Verification Reports (${reports.length})`, icon: FileCheck2 },
          { id: 'disputes', label: `Disputes (${disputes.length})`, icon: AlertTriangle },
          { id: 'verification', label: 'Verification & Profile', icon: UserCircle2 },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTab(t.id as BuyerTab)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                tab === t.id
                  ? 'bg-[var(--sk-bg-brand)] text-white'
                  : 'border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {(tab === 'overview' || tab === 'orders') && (
          <div className="space-y-4">
            {tab === 'overview' && (
              <div className="mb-4 grid grid-cols-1 gap-4 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card sm:grid-cols-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
                    Verification Status
                  </p>
                  <p className="mt-1 font-display text-base font-bold text-[var(--sk-text-primary)]">
                    KYC: {user?.kycStatusDemo || 'Not Submitted'}
                  </p>
                  <Link to="/profile" className="mt-1 inline-block text-xs font-semibold text-[var(--sk-text-brand)] hover:underline">
                    Manage Profile &amp; KYC →
                  </Link>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
                    Saved Devices
                  </p>
                  <p className="mt-1 font-display text-base font-bold text-[var(--sk-text-primary)]">
                    {savedListings.length} in Wishlist · {cart.length} in Cart
                  </p>
                  <button
                    type="button"
                    onClick={() => switchTab('wishlist')}
                    className="mt-1 text-xs font-semibold text-[var(--sk-text-brand)] hover:underline"
                  >
                    Open Saved Products →
                  </button>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
                    Purchase Volume
                  </p>
                  <p className="mt-1 font-display text-base font-bold tabular-nums text-[var(--sk-text-primary)]">
                    {formatInr(orders.reduce((sum, item) => sum + item.amountInr, 0))}
                  </p>
                  <p className="mt-1 text-xs text-[var(--sk-text-muted)]">
                    Across {orders.length} recorded order(s)
                  </p>
                </div>
              </div>
            )}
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
                  <ProductCard
                    key={item.id}
                    product={item}
                    onQuickView={setQuickViewProduct}
                  />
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
                <button
                  type="button"
                  onClick={() => removeAddress(addr.id)}
                  className="mt-2 text-xs font-medium text-[var(--sk-danger)] hover:underline"
                >
                  Remove Address
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'reports' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {reports.map((rep) => (
              <div
                key={rep.reportId}
                className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--sk-text-muted)]">
                    {rep.reportId}
                  </span>
                  <Badge tone={rep.status === 'Active' ? 'trust' : 'warn'}>{rep.status}</Badge>
                </div>
                <h3 className="mt-2 font-display text-sm font-bold">{rep.listingTitle}</h3>
                <p className="mt-1 font-mono text-[11px] text-[var(--sk-text-muted)]">
                  Hash: {rep.blockchainProof.reportHash.slice(0, 22)}...
                </p>
                <div className="mt-3 flex gap-2">
                  <Link to={`/reports/${rep.reportId}`}>
                    <Button size="sm" variant="secondary">
                      Open Report
                    </Button>
                  </Link>
                  <Link to={`/verify/${rep.reportId}`}>
                    <Button size="sm" variant="ghost">
                      <QrCode className="h-3.5 w-3.5" /> Verify Hash
                    </Button>
                  </Link>
                </div>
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

        {tab === 'verification' && (
          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold">Buyer Verification &amp; Profile Settings</h2>
              <Badge tone={user?.credential.status === 'Active' ? 'trust' : 'warn'}>
                Credential {user?.credential.status || 'Pending'}
              </Badge>
            </div>
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-subtle)] p-3.5">
                <p className="text-[var(--sk-text-muted)]">Account Email &amp; City</p>
                <p className="mt-1 font-semibold text-[var(--sk-text-primary)]">
                  {user?.email} · {user?.city || 'City not set'}
                </p>
              </div>
              <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-subtle)] p-3.5">
                <p className="text-[var(--sk-text-muted)]">OTP &amp; KYC Demo Status</p>
                <p className="mt-1 font-semibold text-[var(--sk-text-primary)]">
                  OTP: {user?.mobileVerifiedDemo ? 'Verified (Demo)' : 'Unverified'} · KYC: {user?.kycStatusDemo}
                </p>
              </div>
            </div>
            <Link to="/profile" className="inline-block">
              <Button size="sm">Open Profile &amp; Security Settings</Button>
            </Link>
          </div>
        )}
      </div>

      <ProductQuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </BuyerLayout>
  );
}

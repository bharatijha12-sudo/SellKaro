import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Cpu,
  PackageCheck,
  PlusCircle,
  ShieldCheck,
  Truck,
  UserCheck,
} from 'lucide-react';
import { SellerLayout } from '../layouts/SellerLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAppContext } from '../app/providers';
import { formatInr } from '../lib/formatters';
import { listingService } from '../services/listingService';
import { orderService } from '../services/orderService';
import { isLiveApiConfigured } from '../services/apiClient';
import { MarketplaceListing } from '../types/product';
import { Order } from '../types/order';

type SellerTab = 'overview' | 'listings' | 'reports' | 'orders' | 'kyc';

export function SellerDashboardPage() {
  const { user, pushToast } = useAppContext();
  const [tab, setTab] = useState<SellerTab>('overview');
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const loadData = async () => {
    const all = await listingService.getAllListings({ mine: Boolean(user) });
    if (user) {
      const own = all.filter((i) =>
        i.kind === 'product' ? i.sellerId === user.id : i.freelancerId === user.id
      );
      setListings(own.length > 0 ? own : all);
    } else {
      setListings(all);
    }
    const sellerOrders = await orderService.getOrders('seller');
    setOrders(sellerOrders);
  };

  useEffect(() => {
    void loadData();
  }, [user]);

  const handleDispatchAction = async (
    orderId: string,
    status: 'SELLER_CONFIRMED' | 'IN_TRANSIT' | 'DELIVERED'
  ) => {
    try {
      if (isLiveApiConfigured()) {
        await orderService.updateOrderStatus(orderId, status);
        await loadData();
      }
      pushToast({
        tone: 'trust',
        title: `Order ${orderId} updated to ${status}`,
        description: 'TransactionRegistry milestone recorded.',
      });
    } catch (err: any) {
      pushToast({ tone: 'danger', title: 'Update failed', description: err?.message });
    }
  };

  const productCount = listings.filter((l) => l.kind === 'product').length;
  const serviceCount = listings.filter((l) => l.kind === 'service').length;

  return (
    <SellerLayout>
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--sk-border-subtle)] pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold">Seller Hub</h1>
            <Badge tone={user?.credential.status === 'Active' ? 'trust' : 'warn'}>
              <ShieldCheck className="h-3 w-3" /> Credential {user?.credential.status ?? 'Active'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
            Manage electronics &amp; service listings, inspect AI QuickCheck status, and update
            dispatch milestones.
          </p>
        </div>

        <Link to="/sell">
          <Button>
            <PlusCircle className="h-4 w-4" /> Add Product
          </Button>
        </Link>
      </div>

      {/* Summary Metrics */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
          <div className="flex items-center justify-between text-xs text-[var(--sk-text-muted)]">
            <span>Device Listings</span>
            <PackageCheck className="h-4 w-4 text-[var(--sk-text-brand)]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums">{productCount}</p>
        </div>
        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
          <div className="flex items-center justify-between text-xs text-[var(--sk-text-muted)]">
            <span>Online Services</span>
            <UserCheck className="h-4 w-4 text-[var(--sk-text-brand)]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums">{serviceCount}</p>
        </div>
        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
          <div className="flex items-center justify-between text-xs text-[var(--sk-text-muted)]">
            <span>Sales &amp; Orders</span>
            <Truck className="h-4 w-4 text-[var(--sk-text-brand)]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums">{orders.length}</p>
        </div>
        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
          <div className="flex items-center justify-between text-xs text-[var(--sk-text-muted)]">
            <span>Sandbox Order Volume</span>
            <Cpu className="h-4 w-4 text-[var(--sk-trust)]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums">
            {formatInr(orders.reduce((s, o) => s + o.amountInr, 0))}
          </p>
        </div>
      </div>

      {/* Dashboard Sub-tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            ['overview', 'Overview'],
            ['listings', `My Listings (${listings.length})`],
            ['reports', `Inspection Reports (${productCount})`],
            ['orders', `Sales & Dispatch (${orders.length})`],
            ['kyc', 'Verification & Profile'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              tab === id
                ? 'bg-[var(--sk-bg-brand)] text-white'
                : 'border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        <TrustNoticeBanner kind="demo" />
      </div>

      {(tab === 'overview' || tab === 'orders') && (
        <div className="mt-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
          <h2 className="font-display text-lg font-semibold">
            Sales History &amp; Dispatch Controls ({orders.length})
          </h2>
          <div className="mt-4 divide-y divide-[var(--sk-border-subtle)]">
            {orders.map((ord) => (
              <div
                key={ord.orderId}
                className="flex flex-col justify-between gap-4 py-4 lg:flex-row lg:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--sk-text-muted)]">
                      {ord.orderId}
                    </span>
                    <Badge
                      tone={
                        ord.status === 'Completed' || ord.status === 'COMPLETED'
                          ? 'trust'
                          : 'brand'
                      }
                    >
                      {ord.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm font-semibold">{ord.listingTitle}</p>
                  <p className="text-xs text-[var(--sk-text-muted)]">
                    {formatInr(ord.amountInr)} · Delivery OTP: {ord.deliveryOtpDemo || '4829'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(ord.status === 'PLACED' || ord.status === 'Placed (Demo)') && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleDispatchAction(ord.orderId, 'SELLER_CONFIRMED')}
                    >
                      Confirm Order
                    </Button>
                  )}
                  {(ord.status === 'PLACED' ||
                    ord.status === 'Placed (Demo)' ||
                    ord.status === 'SELLER_CONFIRMED' ||
                    ord.status === 'Seller Confirmed') && (
                    <Button
                      size="sm"
                      onClick={() => void handleDispatchAction(ord.orderId, 'IN_TRANSIT')}
                    >
                      Mark Dispatched
                    </Button>
                  )}
                  {(ord.status === 'IN_TRANSIT' || ord.status === 'In Transit / In Progress') && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleDispatchAction(ord.orderId, 'DELIVERED')}
                    >
                      Mark Delivered
                    </Button>
                  )}
                  <Link to={`/orders/${ord.orderId}`}>
                    <Button size="sm" variant="ghost">
                      Track Order
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {(tab === 'overview' || tab === 'listings' || tab === 'reports') && (
        <div className="mt-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">
              {tab === 'reports'
                ? `Inspection Reports & AI Screening Status (${productCount})`
                : `My Listings (${listings.length})`}
            </h2>
            <Link to="/sell" className="text-xs font-semibold text-[var(--sk-text-brand)] hover:underline">
              + Run New 10-Step Product Wizard
            </Link>
          </div>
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
                      <Badge tone="neutral">{item.category}</Badge>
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
                  {item.kind === 'product' && item.reportId && (
                    <Link to={`/reports/${item.reportId}`}>
                      <Button size="sm" variant="secondary">
                        Condition Report
                      </Button>
                    </Link>
                  )}
                  {item.kind === 'product' && (
                    <Link to={`/quickcheck/${item.id}`}>
                      <Button size="sm" variant="ghost">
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
      )}

      {tab === 'kyc' && (
        <div className="mt-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold">Seller Verification &amp; KYC Status</h2>
            <Badge tone={user?.credential.status === 'Active' ? 'trust' : 'warn'}>
              {user?.credential.status || 'Pending'}
            </Badge>
          </div>
          <p className="text-xs text-[var(--sk-text-secondary)]">
            KYC Status: <span className="font-semibold">{user?.kycStatusDemo}</span> · Credential ID:{' '}
            <span className="font-mono font-semibold">{user?.credential.credentialId}</span>
          </p>
          <p className="text-xs text-[var(--sk-text-muted)]">
            Manage identity document upload, OTP verification, and profile bio on your dedicated
            Profile &amp; KYC page.
          </p>
          <Link to="/profile" className="inline-block">
            <Button size="sm">Open Profile &amp; KYC Settings</Button>
          </Link>
        </div>
      )}
    </SellerLayout>
  );
}

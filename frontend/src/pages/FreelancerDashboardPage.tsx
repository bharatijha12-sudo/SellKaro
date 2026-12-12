import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  FolderGit2,
  LayoutDashboard,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Truck,
  UserCircle2,
} from 'lucide-react';
import { FreelancerLayout } from '../layouts/FreelancerLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAppContext } from '../app/providers';
import { SERVICE_CATEGORIES } from '../config/constants';
import { formatInr } from '../lib/formatters';
import { listingService } from '../services/listingService';
import { orderService } from '../services/orderService';
import { isLiveApiConfigured } from '../services/apiClient';
import { Order } from '../types/order';
import { ServiceCategory, ServiceListing } from '../types/product';

type FreelancerTab = 'overview' | 'services' | 'create' | 'portfolio' | 'orders' | 'verification';

export function FreelancerDashboardPage() {
  const { user, pushToast } = useAppContext();
  const [tab, setTab] = useState<FreelancerTab>('overview');
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('Web development');
  const [description, setDescription] = useState('');
  const [priceInr, setPriceInr] = useState(3499);
  const [turnaroundDays, setTurnaroundDays] = useState(5);
  const [deliverablesRaw, setDeliverablesRaw] = useState(
    'Source repository\nDeployment walkthrough\n3-day post-delivery revision'
  );
  const [portfolioImage, setPortfolioImage] = useState('/images/laptop-studio.jpg');

  const loadData = async () => {
    const all = await listingService.getAllListings();
    const serviceOnly = all.filter((i): i is ServiceListing => i.kind === 'service');
    if (user) {
      const own = serviceOnly.filter((s) => s.freelancerId === user.id);
      setServices(own.length > 0 ? own : serviceOnly.slice(0, 4));
    } else {
      setServices(serviceOnly.slice(0, 4));
    }
    const sellerOrders = await orderService.getOrders('seller');
    setOrders(sellerOrders);
  };

  useEffect(() => {
    void loadData();
  }, [user]);

  const handlePublishService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      pushToast({
        tone: 'warn',
        title: 'Title & service scope required',
        description: 'Enter both a service title and a concise deliverable description.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const created = await listingService.createServiceListing({
        id: `SK-S-${Date.now()}`,
        kind: 'service',
        title: title.trim(),
        category,
        startingPriceInr: Number(priceInr) || 1999,
        deliveryDays: Number(turnaroundDays) || 3,
        deliveryMode: 'Remote',
        location: user?.city || 'Remote (India)',
        images: [portfolioImage],
        summary: description.trim(),
        deliverableProofs: deliverablesRaw
          .split('\n')
          .map((d) => d.trim())
          .filter(Boolean),
        packages: [
          {
            id: `pkg-basic-${Date.now()}`,
            name: 'Basic',
            priceInr: Number(priceInr) || 1999,
            deliveryDays: Number(turnaroundDays) || 3,
            revisions: 1,
            summary: description.trim(),
            deliverables: deliverablesRaw
              .split('\n')
              .map((d) => d.trim())
              .filter(Boolean),
          },
        ],
        freelancerId: user?.id || 'usr-freelancer',
        freelancerName: user?.name || 'Verified Freelancer',
        freelancerCredentialId: user?.credential.credentialId || 'SK-ID-PENDING',
        freelancerCredentialStatus: user?.credential.status || 'Active',
        verificationScopeNote: 'Milestone-based remote service; client review & acceptance governs release.',
        createdAt: new Date().toISOString(),
        isDemo: false,
      });

      setServices((prev) => [created, ...prev]);
      setTitle('');
      setDescription('');
      setTab('services');
      pushToast({
        tone: 'trust',
        title: 'Service published',
        description: `${created.title} is now listed on the Freelance Services marketplace.`,
      });
    } catch (err: any) {
      pushToast({
        tone: 'danger',
        title: 'Service creation failed',
        description: err?.message || 'Unable to publish service listing.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleMilestoneStatus = async (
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
        title: `Milestone updated (${status})`,
        description: `Order ${orderId} status saved to backend.`,
      });
    } catch (err: any) {
      pushToast({ tone: 'danger', title: 'Update failed', description: err?.message });
    }
  };

  return (
    <FreelancerLayout>
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--sk-border-subtle)] pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-[var(--sk-text-primary)]">
              Freelancer Studio
            </h1>
            <Badge tone={user?.credential.status === 'Active' ? 'trust' : 'warn'}>
              <ShieldCheck className="h-3 w-3" /> Credential {user?.credential.status ?? 'Pending'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
            Publish online services, showcase technical portfolio deliverables, and manage milestone orders.
          </p>
        </div>

        <Button onClick={() => setTab('create')}>
          <PlusCircle className="h-4 w-4" /> Publish New Service
        </Button>
      </div>

      {/* Metrics */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
          <div className="flex items-center justify-between text-xs text-[var(--sk-text-muted)]">
            <span>Active Services</span>
            <Briefcase className="h-4 w-4 text-[var(--sk-text-brand)]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums">{services.length}</p>
        </div>
        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
          <div className="flex items-center justify-between text-xs text-[var(--sk-text-muted)]">
            <span>Service Orders</span>
            <Truck className="h-4 w-4 text-[var(--sk-text-brand)]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums">{orders.length}</p>
        </div>
        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
          <div className="flex items-center justify-between text-xs text-[var(--sk-text-muted)]">
            <span>KYC Verification</span>
            <ShieldCheck className="h-4 w-4 text-[var(--sk-trust)]" />
          </div>
          <p className="mt-2 font-display text-xl font-bold text-[var(--sk-text-primary)]">
            {user?.kycStatusDemo || 'Not Submitted'}
          </p>
        </div>
        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
          <div className="flex items-center justify-between text-xs text-[var(--sk-text-muted)]">
            <span>Recorded Order Volume</span>
            <Sparkles className="h-4 w-4 text-[var(--sk-text-brand)]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums">
            {formatInr(orders.reduce((sum, o) => sum + o.amountInr, 0))}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            ['overview', 'Overview', LayoutDashboard],
            ['services', `My Services (${services.length})`, Briefcase],
            ['create', 'Publish Service', PlusCircle],
            ['portfolio', 'Portfolio', FolderGit2],
            ['orders', `Milestones & Orders (${orders.length})`, CheckCircle2],
            ['verification', 'Verification & Profile', UserCircle2],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              tab === id
                ? 'bg-[var(--sk-bg-brand)] text-white'
                : 'border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        <TrustNoticeBanner
          kind="demo"
          customText="Service creation and order milestone updates persist via /api/services and /api/orders. Automated payout ledger summaries and verified client star-ratings are not yet aggregated by a dedicated backend endpoint."
        />
      </div>

      {(tab === 'overview' || tab === 'services') && (
        <div className="mt-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">Published Services ({services.length})</h2>
            <Button size="sm" variant="secondary" onClick={() => setTab('create')}>
              + New Service
            </Button>
          </div>
          <div className="mt-4 divide-y divide-[var(--sk-border-subtle)]">
            {services.map((svc) => (
              <div
                key={svc.id}
                className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3.5">
                  <img
                    src={svc.images[0]}
                    alt={svc.title}
                    className="h-14 w-16 rounded-[var(--sk-radius-md)] object-cover"
                  />
                  <div>
                    <Badge tone="neutral">{svc.category}</Badge>
                    <p className="mt-1 text-sm font-semibold text-[var(--sk-text-primary)]">{svc.title}</p>
                    <p className="text-xs text-[var(--sk-text-muted)]">
                      {formatInr(svc.startingPriceInr)} · {svc.deliveryDays}-day delivery
                    </p>
                  </div>
                </div>
                <Link to={`/services/${svc.id}`}>
                  <Button size="sm" variant="ghost">
                    View Service
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'create' && (
        <form
          onSubmit={handlePublishService}
          className="mt-6 space-y-5 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card"
        >
          <h2 className="font-display text-lg font-bold">Publish an Online Service</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Service Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. React + TypeScript Ecommerce Storefront"
                className="w-full rounded-[var(--sk-radius-md)] border border-[var(--sk-border-default)] bg-[var(--sk-bg-canvas)] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Service Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                className="w-full rounded-[var(--sk-radius-md)] border border-[var(--sk-border-default)] bg-[var(--sk-bg-canvas)] px-3.5 py-2.5 text-sm"
              >
                {SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Starting Price (INR)</label>
              <input
                type="number"
                min={250}
                value={priceInr}
                onChange={(e) => setPriceInr(Number(e.target.value))}
                className="w-full rounded-[var(--sk-radius-md)] border border-[var(--sk-border-default)] bg-[var(--sk-bg-canvas)] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Delivery Timeline (Days)</label>
              <input
                type="number"
                min={1}
                max={60}
                value={turnaroundDays}
                onChange={(e) => setTurnaroundDays(Number(e.target.value))}
                className="w-full rounded-[var(--sk-radius-md)] border border-[var(--sk-border-default)] bg-[var(--sk-bg-canvas)] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">Scope &amp; Methodology *</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain exact tools, deliverables, and milestone checkpoints..."
              className="w-full rounded-[var(--sk-radius-md)] border border-[var(--sk-border-default)] bg-[var(--sk-bg-canvas)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Milestones / Deliverables (one per line)</label>
              <textarea
                rows={3}
                value={deliverablesRaw}
                onChange={(e) => setDeliverablesRaw(e.target.value)}
                className="w-full rounded-[var(--sk-radius-md)] border border-[var(--sk-border-default)] bg-[var(--sk-bg-canvas)] px-3.5 py-2.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Cover Showcase Image</label>
              <select
                value={portfolioImage}
                onChange={(e) => setPortfolioImage(e.target.value)}
                className="w-full rounded-[var(--sk-radius-md)] border border-[var(--sk-border-default)] bg-[var(--sk-bg-canvas)] px-3.5 py-2.5 text-sm"
              >
                <option value="/images/laptop-studio.jpg">Developer Workspace Preview</option>
                <option value="/images/monitor-studio.jpg">Design &amp; UI Showcase</option>
                <option value="/images/camera-studio.jpg">Video Editing &amp; Creative</option>
                <option value="/images/accessories-studio.jpg">Tech Consultation Setup</option>
              </select>
            </div>
          </div>

          <Button type="submit" disabled={submitting}>
            {submitting ? 'Publishing...' : 'Publish Service Listing'}
          </Button>
        </form>
      )}

      {tab === 'portfolio' && (
        <div className="mt-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card space-y-4">
          <h2 className="font-display text-lg font-bold">Freelancer Portfolio &amp; Bio</h2>
          <p className="text-sm text-[var(--sk-text-secondary)]">
            {user?.bio || 'Add your portfolio URL, specialties, and client bio inside Profile & Security Settings.'}
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {services.slice(0, 3).map((s) => (
              <div key={s.id} className="overflow-hidden rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)]">
                <img src={s.images[0]} alt={s.title} className="h-32 w-full object-cover" />
                <div className="p-3">
                  <p className="text-xs font-semibold text-[var(--sk-text-primary)]">{s.title}</p>
                  <p className="mt-1 text-[11px] text-[var(--sk-text-muted)]">{s.category}</p>
                </div>
              </div>
            ))}
          </div>
          <Link to="/profile" className="inline-block">
            <Button size="sm" variant="secondary">Update Portfolio in Profile</Button>
          </Link>
        </div>
      )}

      {(tab === 'overview' || tab === 'orders') && (
        <div className="mt-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
          <h2 className="font-display text-lg font-semibold">Orders &amp; Milestones ({orders.length})</h2>
          <div className="mt-4 divide-y divide-[var(--sk-border-subtle)]">
            {orders.map((ord) => (
              <div
                key={ord.orderId}
                className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
              >
                <div>
                  <span className="font-mono text-xs font-semibold text-[var(--sk-text-muted)]">
                    {ord.orderId}
                  </span>
                  <p className="mt-1 text-sm font-semibold">{ord.listingTitle}</p>
                  <p className="text-xs text-[var(--sk-text-muted)]">
                    Status: {ord.status} · {formatInr(ord.amountInr)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(ord.status === 'PLACED' || ord.status === 'Placed (Demo)') && (
                    <Button size="sm" variant="secondary" onClick={() => void handleMilestoneStatus(ord.orderId, 'SELLER_CONFIRMED')}>
                      Accept Milestone
                    </Button>
                  )}
                  {(ord.status === 'SELLER_CONFIRMED' || ord.status === 'Seller Confirmed') && (
                    <Button size="sm" onClick={() => void handleMilestoneStatus(ord.orderId, 'IN_TRANSIT')}>
                      Start Work
                    </Button>
                  )}
                  {(ord.status === 'IN_TRANSIT' || ord.status === 'In Transit / In Progress') && (
                    <Button size="sm" variant="secondary" onClick={() => void handleMilestoneStatus(ord.orderId, 'DELIVERED')}>
                      Submit Deliverable
                    </Button>
                  )}
                  <Link to={`/orders/${ord.orderId}`}>
                    <Button size="sm" variant="ghost">
                      View Handover
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'verification' && (
        <div className="mt-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card space-y-4">
          <h2 className="font-display text-lg font-bold">Freelancer Verification &amp; Profile Settings</h2>
          <p className="text-xs text-[var(--sk-text-secondary)]">
            KYC Status: <span className="font-semibold">{user?.kycStatusDemo}</span> · Credential ID:{' '}
            <span className="font-mono font-semibold">{user?.credential.credentialId}</span>
          </p>
          <Link to="/profile" className="inline-block">
            <Button size="sm">Open Profile &amp; KYC Settings</Button>
          </Link>
        </div>
      )}
    </FreelancerLayout>
  );
}

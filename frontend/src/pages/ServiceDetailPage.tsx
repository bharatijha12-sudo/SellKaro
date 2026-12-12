import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, Globe, Heart, MessageSquare, ShieldCheck, ShoppingBag } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { TextArea } from '../components/ui/Input';
import { ErrorState } from '../components/feedback/ErrorState';
import { Skeleton } from '../components/ui/Skeleton';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAppContext } from '../app/providers';
import { formatInr } from '../lib/formatters';
import { listingService } from '../services/listingService';
import { ServiceListing } from '../types/product';

export function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { wishlistIds, toggleWishlist, addToCart, pushToast } = useAppContext();
  const [service, setService] = useState<ServiceListing | null>(null);
  const [selectedPkgId, setSelectedPkgId] = useState<string>('');
  const [contactOpen, setContactOpen] = useState(false);
  const [briefNote, setBriefNote] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const found = id ? await listingService.getServiceById(id) : undefined;
      if (active) {
        setService(found ?? null);
        setSelectedPkgId(found?.packages[0]?.id ?? '');
        setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-7xl px-4 py-10">
          <Skeleton className="h-96 w-full" />
        </div>
      </PublicLayout>
    );
  }

  if (!service) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-3xl px-4 py-16">
          <ErrorState
            title="Online service not found"
            description="This service package does not exist in inventory."
            onRetry={() => navigate('/search?kind=service')}
          />
        </div>
      </PublicLayout>
    );
  }

  const activePkg =
    service.packages.find((p) => p.id === selectedPkgId) ?? service.packages[0];
  const wishlisted = wishlistIds.includes(service.id);

  const handleBookMilestone = () => {
    addToCart({
      id: `cart-${service.id}-${activePkg.id}`,
      kind: 'service',
      listingId: service.id,
      title: service.title,
      sellerId: service.freelancerId,
      sellerName: service.freelancerName,
      priceInr: activePkg.priceInr,
      packageName: `${activePkg.name} (${activePkg.deliveryDays} Days)`,
      deliveryDays: activePkg.deliveryDays,
      image: service.images[0],
      reportId: null,
    });
    navigate('/checkout');
  };

  const handleSendBrief = (e: React.FormEvent) => {
    e.preventDefault();
    if (briefNote.trim().length < 5) return;
    setContactOpen(false);
    setBriefNote('');
    pushToast({
      tone: 'trust',
      title: `Scope inquiry logged for ${service.freelancerName} (Demo)`,
      description: 'Milestone request saved for prototype walkthrough.',
    });
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-[var(--sk-text-muted)]">
          <Link to="/" className="hover:text-[var(--sk-text-primary)]">
            Home
          </Link>{' '}
          /{' '}
          <Link to="/search?kind=service" className="hover:text-[var(--sk-text-primary)]">
            Online Services
          </Link>{' '}
          / <span className="text-[var(--sk-text-primary)]">{service.category}</span>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="overflow-hidden rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] shadow-card">
              <img
                src={service.images[0]}
                alt={service.title}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>

            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="dark">Online Service</Badge>
                <Badge tone="brand">{service.category}</Badge>
              </div>
              <h1 className="mt-3 font-display text-2xl font-bold text-[var(--sk-text-primary)]">
                {service.title}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[var(--sk-text-secondary)]">
                {service.summary}
              </p>

              <h2 className="mt-6 text-xs font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
                Verified Milestone Deliverables &amp; Portfolio Proofs
              </h2>
              <ul className="mt-3 space-y-2 text-sm text-[var(--sk-text-secondary)]">
                {service.deliverableProofs.map((proof) => (
                  <li key={proof} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sk-trust)]" />
                    <span>{proof}</span>
                  </li>
                ))}
              </ul>
            </div>

            <TrustNoticeBanner kind="trust" customText={service.verificationScopeNote} />
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
              <h2 className="font-display text-base font-semibold">Select Scope Package</h2>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {service.packages.map((pkg) => (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPkgId(pkg.id)}
                    className={`rounded-[var(--sk-radius-md)] border px-3 py-2 text-center text-xs font-semibold transition-colors ${
                      activePkg.id === pkg.id
                        ? 'border-[var(--sk-bg-brand)] bg-[var(--sk-bg-brand-soft)] text-[var(--sk-text-brand)]'
                        : 'border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] text-[var(--sk-text-secondary)]'
                    }`}
                  >
                    {pkg.name}
                  </button>
                ))}
              </div>

              <div className="mt-5 border-t border-[var(--sk-border-subtle)] pt-4">
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-2xl font-extrabold tabular-nums">
                    {formatInr(activePkg.priceInr)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--sk-text-secondary)]">
                    <Clock className="h-3.5 w-3.5" /> {activePkg.deliveryDays} days ·{' '}
                    {activePkg.revisions} revisions
                  </span>
                </div>
                <p className="mt-2 text-xs text-[var(--sk-text-secondary)]">{activePkg.summary}</p>
                <ul className="mt-3 space-y-1.5 text-xs text-[var(--sk-text-primary)]">
                  {activePkg.deliverables.map((d) => (
                    <li key={d} className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--sk-trust)]" /> {d}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 space-y-2.5">
                <div className="flex gap-2">
                  <Button fullWidth size="lg" onClick={handleBookMilestone}>
                    <ShoppingBag className="h-4 w-4" /> Book Milestone (Demo)
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => toggleWishlist(service.id)}
                    aria-label="Save service"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        wishlisted ? 'fill-[var(--sk-danger)] text-[var(--sk-danger)]' : ''
                      }`}
                    />
                  </Button>
                </div>
                <Button
                  fullWidth
                  variant="ghost"
                  size="sm"
                  onClick={() => setContactOpen(true)}
                >
                  <MessageSquare className="h-3.5 w-3.5" /> Contact Freelancer
                </Button>
              </div>
            </div>

            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold">Freelancer Credential</h2>
                <Badge tone={service.freelancerCredentialStatus === 'Active' ? 'trust' : 'warn'}>
                  <ShieldCheck className="h-3 w-3" /> {service.freelancerCredentialStatus}
                </Badge>
              </div>
              <p className="mt-2 text-sm font-medium">{service.freelancerName}</p>
              <p className="font-mono text-xs text-[var(--sk-text-muted)]">
                Credential: {service.freelancerCredentialId} ·{' '}
                <Globe className="inline h-3 w-3" /> {service.location}
              </p>
              <Link
                to={`/sellers/${service.freelancerId}`}
                className="mt-3 inline-block text-xs font-semibold text-[var(--sk-text-brand)] hover:underline"
              >
                View Freelancer Portfolio &amp; Listings →
              </Link>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title={`Message ${service.freelancerName}`}
      >
        <form onSubmit={handleSendBrief} className="space-y-4">
          <TextArea
            label="Project Scope Question"
            value={briefNote}
            onChange={(e) => setBriefNote(e.target.value)}
            placeholder="Share timeline, deliverables, or integration requirements..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setContactOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Send Scope Inquiry (Demo)
            </Button>
          </div>
        </form>
      </Modal>
    </PublicLayout>
  );
}

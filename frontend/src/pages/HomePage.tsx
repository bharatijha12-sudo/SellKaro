import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Layers,
  QrCode,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { ProductCard } from '../components/ui/ProductCard';
import { ServiceCard } from '../components/ui/ServiceCard';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/feedback/LoadingState';
import { ErrorState } from '../components/feedback/ErrorState';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { listingService } from '../services/listingService';
import { MarketplaceListing, ProductListing, ServiceListing } from '../types/product';
import { PRODUCT_CATEGORIES, SERVICE_CATEGORIES } from '../config/constants';

export function HomePage() {
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [heroMode, setHeroMode] = useState<'product' | 'service'>('product');
  const [quickQuery, setQuickQuery] = useState('');
  const navigate = useNavigate();

  const loadListings = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await listingService.getAllListings();
      setListings(data);
    } catch {
      setError('Could not load marketplace listings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadListings();
  }, []);

  const products = listings.filter((x): x is ProductListing => x.kind === 'product');
  const services = listings.filter((x): x is ServiceListing => x.kind === 'service');

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/search?kind=${heroMode}&q=${encodeURIComponent(quickQuery.trim())}`);
  };

  return (
    <PublicLayout>
      {/* Editorial Hero with 3D-Pedestal Showcase */}
      <section className="border-b border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="trust">Evidence-Backed Commerce</Badge>
              <Badge tone="neutral">Products + Online Services</Badge>
            </div>

            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[var(--sk-text-primary)] sm:text-5xl sm:leading-[1.1]">
              Buy with confidence.
              <br />
              Sell with evidence.
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--sk-text-secondary)]">
              SellKaro pairs second-hand electronics and vetted online digital services with
              structured condition reports, AI-assisted QuickCheck observations, and
              tamper-evident blockchain integrity records.
            </p>

            {/* Dual Marketplace Search Bar */}
            <form
              onSubmit={handleQuickSearch}
              className="mt-7 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-2 shadow-card"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-subtle)] p-1">
                  <button
                    type="button"
                    onClick={() => setHeroMode('product')}
                    className={`rounded-[var(--sk-radius-sm)] px-3 py-1.5 text-xs font-semibold transition-colors ${
                      heroMode === 'product'
                        ? 'bg-[var(--sk-bg-surface)] text-[var(--sk-text-primary)] shadow-sm'
                        : 'text-[var(--sk-text-secondary)]'
                    }`}
                  >
                    Products
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroMode('service')}
                    className={`rounded-[var(--sk-radius-sm)] px-3 py-1.5 text-xs font-semibold transition-colors ${
                      heroMode === 'service'
                        ? 'bg-[var(--sk-bg-surface)] text-[var(--sk-text-primary)] shadow-sm'
                        : 'text-[var(--sk-text-secondary)]'
                    }`}
                  >
                    Online Services
                  </button>
                </div>

                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sk-text-muted)]" />
                  <input
                    type="search"
                    value={quickQuery}
                    onChange={(e) => setQuickQuery(e.target.value)}
                    placeholder={
                      heroMode === 'product'
                        ? 'Search verified phones, laptops, cameras...'
                        : 'Search React audits, Figma systems, smart contract reviews...'
                    }
                    className="h-10 w-full bg-transparent pl-9 pr-3 text-sm text-[var(--sk-text-primary)] placeholder:text-[var(--sk-text-muted)] focus:outline-none"
                  />
                </div>

                <Button type="submit" size="md">
                  Browse {heroMode === 'product' ? 'Products' : 'Services'}
                </Button>
              </div>
            </form>

            <div className="mt-5 flex flex-wrap gap-2">
              {(heroMode === 'product' ? PRODUCT_CATEGORIES : SERVICE_CATEGORIES).map((cat) => (
                <Link
                  key={cat}
                  to={`/search?kind=${heroMode}&category=${encodeURIComponent(cat)}`}
                  className="rounded-full border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] px-3 py-1 text-xs font-medium text-[var(--sk-text-secondary)] transition-colors hover:border-[var(--sk-border-strong)] hover:text-[var(--sk-text-primary)]"
                >
                  {cat}
                </Link>
              ))}
            </div>
          </div>

          {/* Tactile 3D-Pedestal Preview Card */}
          <div className="sk-pedestal-stage lg:col-span-5">
            <div className="sk-pedestal-card rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-4">
              <div className="overflow-hidden rounded-[var(--sk-radius-lg)] bg-[var(--sk-bg-subtle)]">
                <img
                  src={
                    heroMode === 'product'
                      ? '/images/phone-studio.jpg'
                      : '/images/service-workspace.jpg'
                  }
                  alt={
                    heroMode === 'product'
                      ? 'Verified hardware listing showcase'
                      : 'Verified online service showcase'
                  }
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>

              <div className="mt-4 rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium text-[var(--sk-text-muted)]">
                    {heroMode === 'product' ? 'REPORT SK-R-9042 (DEMO)' : 'MILESTONE ESCROW (DEMO)'}
                  </span>
                  <Badge tone="trust">Hash Anchored</Badge>
                </div>
                <p className="mt-1.5 font-display text-sm font-semibold text-[var(--sk-text-primary)]">
                  {heroMode === 'product'
                    ? 'Apple iPhone 15 Pro · 256GB Natural Titanium'
                    : 'React + TypeScript Architecture & Perf Audit'}
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px] text-[var(--sk-text-secondary)]">
                  <div className="rounded-[var(--sk-radius-sm)] bg-[var(--sk-bg-subtle)] px-2.5 py-1.5">
                    <span className="block text-[10px] text-[var(--sk-text-muted)]">
                      {heroMode === 'product' ? 'Evidence Sources' : 'Package Tiers'}
                    </span>
                    <span className="font-medium text-[var(--sk-text-primary)]">
                      {heroMode === 'product' ? 'Declared + Tested + AI' : 'Basic / Standard / Pro'}
                    </span>
                  </div>
                  <div className="rounded-[var(--sk-radius-sm)] bg-[var(--sk-bg-subtle)] px-2.5 py-1.5">
                    <span className="block text-[10px] text-[var(--sk-text-muted)]">
                      Unverified Items
                    </span>
                    <span className="font-medium text-[var(--sk-text-primary)]">
                      Explicitly Listed
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <TrustNoticeBanner kind="trust" />

        {/* Featured Second-Hand Products */}
        <section className="mt-10" aria-labelledby="featured-products-heading">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2
                id="featured-products-heading"
                className="font-display text-2xl font-bold text-[var(--sk-text-primary)]"
              >
                Second-Hand Electronics
              </h2>
              <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
                Listings show seller credentials separately from condition reports and unverified
                hardware boundaries.
              </p>
            </div>
            <Link
              to="/search?kind=product"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sk-text-brand)] hover:underline shrink-0"
            >
              All products <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <LoadingState count={3} />
          ) : error ? (
            <ErrorState description={error} onRetry={loadListings} />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* Featured Online Services */}
        <section className="mt-14" aria-labelledby="featured-services-heading">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2
                id="featured-services-heading"
                className="font-display text-2xl font-bold text-[var(--sk-text-primary)]"
              >
                Online Freelance Services
              </h2>
              <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
                Milestone-backed digital scopes with transparent delivery SLAs and verified
                freelancer credentials.
              </p>
            </div>
            <Link
              to="/search?kind=service"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sk-text-brand)] hover:underline shrink-0"
            >
              All services <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {!loading && !error && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          )}
        </section>

        {/* How SellKaro Verification Works (4 Honest Pillars) */}
        <section className="mt-16 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card sm:p-8">
          <div className="max-w-2xl">
            <Badge tone="brand">Trust Architecture</Badge>
            <h2 className="mt-3 font-display text-2xl font-bold text-[var(--sk-text-primary)]">
              Transparent evidence — never a generic &ldquo;100% verified&rdquo; stamp
            </h2>
            <p className="mt-2 text-sm text-[var(--sk-text-secondary)]">
              SellKaro separates identity credentials, product/service evidence, transaction
              milestones, and dispute resolution across four auditable layers.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: ShieldCheck,
                title: '1. Identity Credential',
                body: 'Seller or freelancer credential ID, status, and expiry registered in IdentityRegistry. PII remains strictly off-chain.',
              },
              {
                icon: Cpu,
                title: '2. AI QuickCheck',
                body: 'Extracts visible OCR text and flags photo/claim mismatches. Uncertain cases escalate to human reviewers.',
              },
              {
                icon: FileCheck2,
                title: '3. Condition Report',
                body: 'Explicitly distinguishes seller-declared, seller-tested, AI-assisted observation, and what was not checked.',
              },
              {
                icon: QrCode,
                title: '4. QR Hash Verification',
                body: 'Anyone can scan or enter a report ID to verify content integrity against the ProductRegistry hash.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-4"
                >
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-brand-soft)] text-[var(--sk-text-brand)]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="font-display text-sm font-semibold text-[var(--sk-text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--sk-text-secondary)]">
                    {item.body}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[var(--sk-border-subtle)] pt-5">
            <Link to="/reports/SK-R-9042">
              <Button variant="secondary" size="sm">
                <Layers className="h-3.5 w-3.5" /> Inspect Sample Condition Report
              </Button>
            </Link>
            <Link to="/verify/SK-R-9042">
              <Button variant="ghost" size="sm">
                <CheckCircle2 className="h-3.5 w-3.5" /> Test QR &amp; Hash Verifier
              </Button>
            </Link>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}

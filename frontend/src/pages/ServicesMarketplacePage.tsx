import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { ServiceCard } from '../components/ui/ServiceCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Input';
import { LoadingState } from '../components/feedback/LoadingState';
import { EmptyState } from '../components/feedback/EmptyState';
import { SERVICE_CATEGORIES } from '../config/constants';
import { listingService } from '../services/listingService';
import { ServiceListing } from '../types/product';

export function ServicesMarketplacePage() {
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'price-asc' | 'price-desc'>('newest');

  useEffect(() => {
    void listingService.getAllListings().then((all) => {
      setServices(all.filter((x): x is ServiceListing => x.kind === 'service'));
      setLoading(false);
    });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services
      .filter((s) => {
        if (selectedCat !== 'All' && !s.category.toLowerCase().includes(selectedCat.toLowerCase())) {
          return false;
        }
        if (q) {
          const hay = `${s.title} ${s.category} ${s.summary} ${s.freelancerName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.startingPriceInr - b.startingPriceInr;
        if (sortBy === 'price-desc') return b.startingPriceInr - a.startingPriceInr;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [services, selectedCat, query, sortBy]);

  return (
    <PublicLayout>
      {/* Hero Banner */}
      <section className="border-b border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <Badge tone="dark">Freelance Services Marketplace</Badge>
            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Verified Freelancers. Clear Milestones.
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--sk-text-secondary)]">
              Connect with vetted developers, designers, and creative specialists. Review identity
              credentials, portfolio deliverables, and fixed package timelines before booking.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/register">
                <Button size="md">
                  <Briefcase className="h-4 w-4" /> Register as Freelancer
                </Button>
              </Link>
              <Link to="/freelancer">
                <Button variant="secondary" size="md">
                  Open Freelancer Dashboard
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-3 shadow-card">
              <img
                src="/images/service-workspace.jpg"
                alt="Freelance workspace and portfolio deliverables"
                className="aspect-[16/10] w-full rounded-[var(--sk-radius-lg)] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* 8 Prompt Service Categories */}
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCat('All')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedCat === 'All'
                ? 'bg-[var(--sk-bg-brand)] text-white'
                : 'border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)]'
            }`}
          >
            All Categories
          </button>
          {SERVICE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedCat === cat
                  ? 'bg-[var(--sk-bg-brand)] text-white'
                  : 'border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search & Sort Row */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sk-text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search React, UI/UX, Solidity audit, content..."
              className="h-10 w-full rounded-[var(--sk-radius-md)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] pl-9 pr-3 text-sm focus:border-[var(--sk-border-focus)] focus:outline-none"
            />
          </div>
          <div className="w-48">
            <Select
              label=""
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              options={[
                { label: 'Newest Services', value: 'newest' },
                { label: 'Price: Low to High', value: 'price-asc' },
                { label: 'Price: High to Low', value: 'price-desc' },
              ]}
            />
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-[var(--sk-text-secondary)]">
            <ShieldCheck className="h-4 w-4 text-[var(--sk-trust)]" />
            <span>
              Freelancer identity statuses are anchored in IdentityRegistry. Milestone deliveries
              never fabricate unsubmitted ratings or reviews.
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--sk-text-muted)]">
            <Sparkles className="h-3.5 w-3.5" /> {filtered.length} service(s)
          </span>
        </div>

        {loading ? (
          <LoadingState count={3} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={`No services matched "${selectedCat}"`}
            description="Try viewing All Categories or publish your own service via the Freelancer Dashboard."
            action={
              <Button size="sm" variant="secondary" onClick={() => { setSelectedCat('All'); setQuery(''); }}>
                Show All Services
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((svc) => (
              <ServiceCard key={svc.id} service={svc} />
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { RotateCcw, Scale, Search, SlidersHorizontal, X } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { ProductCard } from '../components/ui/ProductCard';
import { ServiceCard } from '../components/ui/ServiceCard';
import { ProductQuickViewModal } from '../components/ui/ProductQuickViewModal';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Input';
import { LoadingState } from '../components/feedback/LoadingState';
import { EmptyState } from '../components/feedback/EmptyState';
import { ErrorState } from '../components/feedback/ErrorState';
import {
  CONDITION_GRADES,
  ELECTRONICS_CATEGORIES_META,
  PRODUCT_CATEGORIES,
  SERVICE_CATEGORIES,
} from '../config/constants';
import { useAppContext } from '../app/providers';
import { useDebounce } from '../hooks/useDebounce';
import { formatInr } from '../lib/formatters';
import { listingService } from '../services/listingService';
import { MarketplaceListing, ProductListing, SearchFilters } from '../types/product';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { compareIds, toggleCompare, clearCompare } = useAppContext();

  const initialKind = (searchParams.get('kind') as SearchFilters['kind']) || 'product';
  const initialCategory = searchParams.get('category') || 'All';
  const initialQuery = searchParams.get('q') || '';

  const [filters, setFilters] = useState<SearchFilters>({
    kind: initialKind,
    query: initialQuery,
    category: initialCategory,
    condition: 'All',
    reportFilter: 'all',
    credentialOnly: false,
    maxPriceInr: null,
    sortBy: 'newest',
  });
  const [brandFilter, setBrandFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');
  const [compareOpen, setCompareOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductListing | null>(null);

  const debouncedQuery = useDebounce(filters.query, 180);
  const [allResults, setAllResults] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      kind: (searchParams.get('kind') as SearchFilters['kind']) || prev.kind,
      category: searchParams.get('category') || 'All',
      query: searchParams.get('q') ?? prev.query,
    }));
  }, [searchParams]);

  const runSearch = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await listingService.searchListings({
        ...filters,
        query: debouncedQuery,
      });
      setAllResults(data);
    } catch {
      setError('Failed to search marketplace inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runSearch();
  }, [
    filters.kind,
    filters.category,
    filters.condition,
    filters.reportFilter,
    filters.credentialOnly,
    filters.maxPriceInr,
    filters.sortBy,
    debouncedQuery,
  ]);

  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    allResults.forEach((item) => {
      if (item.kind === 'product' && item.brand) set.add(item.brand);
    });
    return ['All', ...Array.from(set)];
  }, [allResults]);

  const availableLocations = useMemo(() => {
    const set = new Set<string>();
    allResults.forEach((item) => {
      if (item.location) set.add(item.location.split(',')[0].trim());
    });
    return ['All', ...Array.from(set)];
  }, [allResults]);

  const displayedResults = useMemo(() => {
    return allResults.filter((item) => {
      if (brandFilter !== 'All') {
        if (item.kind !== 'product' || item.brand.toLowerCase() !== brandFilter.toLowerCase()) {
          return false;
        }
      }
      if (locationFilter !== 'All') {
        if (!item.location.toLowerCase().includes(locationFilter.toLowerCase())) {
          return false;
        }
      }
      return true;
    });
  }, [allResults, brandFilter, locationFilter]);

  const comparedProducts = useMemo(() => {
    return allResults.filter(
      (item): item is ProductListing => item.kind === 'product' && compareIds.includes(item.id)
    );
  }, [allResults, compareIds]);

  const categoryOptions =
    filters.kind === 'product'
      ? ['All', ...PRODUCT_CATEGORIES]
      : filters.kind === 'service'
      ? ['All', ...SERVICE_CATEGORIES]
      : ['All', ...PRODUCT_CATEGORIES, ...SERVICE_CATEGORIES];

  const resetFilters = () => {
    setSearchParams({});
    setBrandFilter('All');
    setLocationFilter('All');
    setFilters({
      kind: 'product',
      query: '',
      category: 'All',
      condition: 'All',
      reportFilter: 'all',
      credentialOnly: false,
      maxPriceInr: null,
      sortBy: 'newest',
    });
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header & Track Switch */}
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--sk-border-subtle)] pb-6 sm:flex-row sm:items-end">
          <div>
            <Badge tone="brand">Explore Marketplace</Badge>
            <h1 className="mt-2 font-display text-2xl font-bold text-[var(--sk-text-primary)] sm:text-3xl">
              Shop Verified Second-Hand Electronics
            </h1>
            <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
              Compare prices, inspect real Condition Reports, filter by brand and location, or
              explore milestone-backed services.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(['product', 'service', 'all'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilters((f) => ({ ...f, kind: k, category: 'All' }))}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  filters.kind === k
                    ? 'bg-[var(--sk-bg-brand)] text-white'
                    : 'border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)]'
                }`}
              >
                {k === 'all' ? 'All Listings' : k === 'product' ? 'Products' : 'Online Services'}
              </button>
            ))}
          </div>
        </div>

        {/* Image-Based Category Browsing Strip */}
        {filters.kind !== 'service' && (
          <div className="mt-6 flex gap-3 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, category: 'All' }))}
              className={`min-w-[116px] shrink-0 rounded-[var(--sk-radius-lg)] border p-2.5 text-left transition-all ${
                filters.category === 'All'
                  ? 'border-[var(--sk-bg-brand)] bg-[var(--sk-bg-brand-soft)] shadow-sm'
                  : 'border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] hover:bg-[var(--sk-bg-subtle)]'
              }`}
            >
              <img
                src="/images/hero-banner-devices.jpg"
                alt="All electronics"
                className="h-12 w-full rounded-[var(--sk-radius-sm)] object-cover"
              />
              <p className="mt-2 font-display text-xs font-bold">All Tech</p>
            </button>
            {ELECTRONICS_CATEGORIES_META.map((cat) => {
              const active = filters.category.toLowerCase() === cat.name.toLowerCase();
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, category: cat.name }))}
                  className={`min-w-[128px] shrink-0 rounded-[var(--sk-radius-lg)] border p-2.5 text-left transition-all ${
                    active
                      ? 'border-[var(--sk-bg-brand)] bg-[var(--sk-bg-brand-soft)] shadow-sm'
                      : 'border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] hover:bg-[var(--sk-bg-subtle)]'
                  }`}
                >
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-12 w-full rounded-[var(--sk-radius-sm)] object-cover"
                  />
                  <p className="mt-2 truncate font-display text-xs font-bold">
                    {cat.shortLabel || cat.name}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {/* Compare Sticky Bar */}
        {compareIds.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--sk-radius-lg)] border border-[var(--sk-bg-brand)] bg-[var(--sk-bg-brand-soft)] px-4 py-3 text-xs">
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-[var(--sk-text-brand)]" />
              <span className="font-semibold text-[var(--sk-text-primary)]">
                {compareIds.length} device(s) selected for comparison
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={() => setCompareOpen(true)} disabled={comparedProducts.length < 2}>
                Compare Now ({comparedProducts.length})
              </Button>
              <Button size="sm" variant="ghost" onClick={clearCompare}>
                Clear
              </Button>
            </div>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sidebar Filters */}
          <aside className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card lg:col-span-3 lg:self-start">
            <div className="mb-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-display text-sm font-semibold">
                <SlidersHorizontal className="h-4 w-4 text-[var(--sk-text-brand)]" />
                Filters &amp; Sort
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sk-text-muted)] hover:text-[var(--sk-text-primary)]"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="search-filter-q"
                  className="mb-1.5 block text-xs font-medium text-[var(--sk-text-primary)]"
                >
                  Search Keyword
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--sk-text-muted)]" />
                  <input
                    id="search-filter-q"
                    type="search"
                    value={filters.query}
                    onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                    placeholder="iPhone, ThinkPad, PS5..."
                    className="h-9 w-full rounded-[var(--sk-radius-md)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] pl-8 pr-3 text-xs focus:border-[var(--sk-border-focus)] focus:outline-none"
                  />
                </div>
              </div>

              <Select
                label="Category"
                value={filters.category}
                onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
                options={categoryOptions.map((c) => ({ label: c, value: c }))}
              />

              {filters.kind !== 'service' && (
                <>
                  <Select
                    label="Condition"
                    value={filters.condition}
                    onChange={(e) => setFilters((f) => ({ ...f, condition: e.target.value }))}
                    options={[
                      { label: 'All Conditions', value: 'All' },
                      ...CONDITION_GRADES.map((c) => ({ label: c, value: c })),
                    ]}
                  />
                  <Select
                    label="Brand"
                    value={brandFilter}
                    onChange={(e) => setBrandFilter(e.target.value)}
                    options={availableBrands.map((b) => ({ label: b, value: b }))}
                  />
                  <Select
                    label="Location"
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    options={availableLocations.map((l) => ({ label: l, value: l }))}
                  />
                  <Select
                    label="Max Price (INR)"
                    value={filters.maxPriceInr ? String(filters.maxPriceInr) : ''}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        maxPriceInr: e.target.value ? Number(e.target.value) : null,
                      }))
                    }
                    options={[
                      { label: 'Any Price', value: '' },
                      { label: 'Up to ₹15,000', value: '15000' },
                      { label: 'Up to ₹35,000', value: '35000' },
                      { label: 'Up to ₹75,000', value: '75000' },
                      { label: 'Up to ₹1,30,000', value: '130000' },
                    ]}
                  />
                  <Select
                    label="Inspection Report Status"
                    value={filters.reportFilter}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        reportFilter: e.target.value as SearchFilters['reportFilter'],
                      }))
                    }
                    options={[
                      { label: 'Any Report Status', value: 'all' },
                      { label: 'Active Report Ready', value: 'report-active' },
                      { label: 'Human Review Queued', value: 'human-review' },
                    ]}
                  />
                </>
              )}

              <Select
                label="Sort By"
                value={filters.sortBy}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    sortBy: e.target.value as SearchFilters['sortBy'],
                  }))
                }
                options={[
                  { label: 'Newest First', value: 'newest' },
                  { label: 'Price: Low to High', value: 'price-asc' },
                  { label: 'Price: High to Low', value: 'price-desc' },
                ]}
              />

              <label className="flex items-center gap-2 pt-1 text-xs text-[var(--sk-text-secondary)]">
                <input
                  type="checkbox"
                  checked={filters.credentialOnly}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, credentialOnly: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-[var(--sk-border-strong)]"
                />
                Verified Active Seller Credentials Only
              </label>
            </div>
          </aside>

          {/* Listings Grid */}
          <div className="lg:col-span-9">
            <div className="mb-4 flex items-center justify-between text-xs text-[var(--sk-text-secondary)]">
              <span>{loading ? 'Loading inventory...' : `${displayedResults.length} listing(s) found`}</span>
              {filters.kind !== 'service' && (
                <span className="text-[var(--sk-text-muted)]">Tip: Tap scale icon on cards to compare</span>
              )}
            </div>

            {loading ? (
              <LoadingState count={6} />
            ) : error ? (
              <ErrorState description={error} onRetry={runSearch} />
            ) : displayedResults.length === 0 ? (
              <EmptyState
                title="No matching listings found"
                description="Try clearing your search keyword or expanding your price and condition filters."
                action={
                  <Button variant="secondary" size="sm" onClick={resetFilters}>
                    Clear All Filters
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {displayedResults.map((item) =>
                  item.kind === 'product' ? (
                    <ProductCard
                      key={item.id}
                      product={item}
                      onQuickView={setQuickViewProduct}
                      showCompare
                    />
                  ) : (
                    <ServiceCard key={item.id} service={item} />
                  )
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <ProductQuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />

      {/* Side-by-Side Comparison Modal */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Compare Electronics Side-by-Side"
        maxWidthClass="max-w-3xl"
      >
        {comparedProducts.length === 0 ? (
          <p className="text-xs text-[var(--sk-text-secondary)]">Select at least 2 products to compare.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--sk-border-subtle)]">
                  <th className="py-2 pr-3 text-[var(--sk-text-muted)]">Specification</th>
                  {comparedProducts.map((p) => (
                    <th key={p.id} className="py-2 px-3 font-display font-bold">
                      <div className="flex items-center justify-between gap-2">
                        <Link to={`/products/${p.id}`} className="hover:underline line-clamp-1">
                          {p.model}
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleCompare(p.id)}
                          aria-label={`Remove ${p.model}`}
                          className="text-[var(--sk-text-muted)] hover:text-[var(--sk-danger)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sk-border-subtle)]">
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-[var(--sk-text-muted)]">Price</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="py-2.5 px-3 font-bold tabular-nums">
                      {formatInr(p.priceInr)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-[var(--sk-text-muted)]">Condition</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="py-2.5 px-3">{p.condition}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-[var(--sk-text-muted)]">Battery Health</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="py-2.5 px-3">{p.batteryHealth || 'Not specified'}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-[var(--sk-text-muted)]">Seller KYC</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="py-2.5 px-3">{p.sellerCredentialStatus}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-[var(--sk-text-muted)]">Condition Report</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="py-2.5 px-3">
                      {p.reportId ? `${p.reportId} (${p.reportStatus})` : 'Unavailable'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-medium text-[var(--sk-text-muted)]">Known Defects</td>
                  {comparedProducts.map((p) => (
                    <td key={p.id} className="py-2.5 px-3">{p.knownDefects[0]}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </PublicLayout>
  );
}

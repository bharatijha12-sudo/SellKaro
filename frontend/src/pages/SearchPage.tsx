import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, RotateCcw } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { ProductCard } from '../components/ui/ProductCard';
import { ServiceCard } from '../components/ui/ServiceCard';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Input';
import { LoadingState } from '../components/feedback/LoadingState';
import { EmptyState } from '../components/feedback/EmptyState';
import { ErrorState } from '../components/feedback/ErrorState';
import {
  CONDITION_GRADES,
  PRODUCT_CATEGORIES,
  SERVICE_CATEGORIES,
} from '../config/constants';
import { useDebounce } from '../hooks/useDebounce';
import { listingService } from '../services/listingService';
import { MarketplaceListing, SearchFilters } from '../types/product';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialKind = (searchParams.get('kind') as SearchFilters['kind']) || 'all';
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

  const debouncedQuery = useDebounce(filters.query, 200);
  const [results, setResults] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      kind: (searchParams.get('kind') as SearchFilters['kind']) || 'all',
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
      setResults(data);
    } catch {
      setError('Failed to search listings.');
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

  const categoryOptions =
    filters.kind === 'product'
      ? ['All', ...PRODUCT_CATEGORIES]
      : filters.kind === 'service'
      ? ['All', ...SERVICE_CATEGORIES]
      : ['All', ...PRODUCT_CATEGORIES, ...SERVICE_CATEGORIES];

  const resetFilters = () => {
    setSearchParams({});
    setFilters({
      kind: 'all',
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
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--sk-border-subtle)] pb-6 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--sk-text-primary)] sm:text-3xl">
              Browse Marketplace
            </h1>
            <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
              Filter across verified second-hand electronics and milestone-backed online services.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(['all', 'product', 'service'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() =>
                  setFilters((f) => ({ ...f, kind: k, category: 'All' }))
                }
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  filters.kind === k
                    ? 'bg-[var(--sk-bg-dark)] text-white'
                    : 'border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)]'
                }`}
              >
                {k === 'all' ? 'All Listings' : k === 'product' ? 'Products' : 'Online Services'}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Filter Rail */}
          <aside className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card lg:col-span-3 lg:self-start">
            <div className="mb-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-display text-sm font-semibold">
                <SlidersHorizontal className="h-4 w-4 text-[var(--sk-text-brand)]" />
                Filters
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
                  Keyword
                </label>
                <input
                  id="search-filter-q"
                  type="search"
                  value={filters.query}
                  onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                  placeholder="Model, brand, service..."
                  className="h-9 w-full rounded-[var(--sk-radius-md)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] px-3 text-sm focus:border-[var(--sk-border-focus)] focus:outline-none"
                />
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
                    label="Condition (Products)"
                    value={filters.condition}
                    onChange={(e) => setFilters((f) => ({ ...f, condition: e.target.value }))}
                    options={[
                      { label: 'All Conditions', value: 'All' },
                      ...CONDITION_GRADES.map((c) => ({ label: c, value: c })),
                    ]}
                  />
                  <Select
                    label="Condition Report Status"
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
                Active Seller/Freelancer Credential only
              </label>
            </div>
          </aside>

          {/* Results Grid */}
          <div className="lg:col-span-9">
            <div className="mb-4 flex items-center justify-between text-xs text-[var(--sk-text-secondary)]">
              <span>{loading ? 'Searching...' : `${results.length} listings shown (Demo)`}</span>
            </div>

            {loading ? (
              <LoadingState count={6} />
            ) : error ? (
              <ErrorState description={error} onRetry={runSearch} />
            ) : results.length === 0 ? (
              <EmptyState
                title="No matching listings found"
                description="Try clearing your keyword or switching between Second-Hand Products and Online Services."
                action={
                  <Button variant="secondary" size="sm" onClick={resetFilters}>
                    Clear All Filters
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {results.map((item) =>
                  item.kind === 'product' ? (
                    <ProductCard key={item.id} product={item} />
                  ) : (
                    <ServiceCard key={item.id} service={item} />
                  )
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

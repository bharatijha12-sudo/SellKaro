import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { ProductCard } from '../components/ui/ProductCard';
import { ProductQuickViewModal } from '../components/ui/ProductQuickViewModal';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/feedback/LoadingState';
import { EmptyState } from '../components/feedback/EmptyState';
import { Button } from '../components/ui/Button';
import { ELECTRONICS_CATEGORIES_META } from '../config/constants';
import { listingService } from '../services/listingService';
import { ProductListing } from '../types/product';

export function CategoryPage() {
  const { slug } = useParams<{ slug?: string }>();
  const activeMeta = slug
    ? ELECTRONICS_CATEGORIES_META.find((c) => c.slug === slug)
    : undefined;

  const [products, setProducts] = useState<ProductListing[]>([]);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductListing | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    void listingService
      .searchListings({
        kind: 'product',
        query: '',
        category: activeMeta?.name || 'All',
        condition: 'All',
        reportFilter: 'all',
        credentialOnly: false,
        maxPriceInr: null,
        sortBy: 'newest',
      })
      .then((res) => {
        setProducts(res.filter((x): x is ProductListing => x.kind === 'product'));
        setLoading(false);
      });
  }, [activeMeta?.name]);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="border-b border-[var(--sk-border-subtle)] pb-6">
          <Badge tone="brand">Electronics Categories</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
            {activeMeta ? activeMeta.name : 'All Second-Hand Electronics Categories'}
          </h1>
          <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
            {activeMeta
              ? `${activeMeta.tagline} · Popular brands: ${activeMeta.sampleBrands.join(', ')}`
              : 'Browse 10 dedicated electronics categories backed by Condition Reports and SHA-256 registry proofs.'}
          </p>
        </div>

        {/* Category Switcher Grid */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {ELECTRONICS_CATEGORIES_META.map((cat) => {
            const isSelected = activeMeta?.slug === cat.slug;
            return (
              <Link
                key={cat.slug}
                to={`/categories/${cat.slug}`}
                className={`flex items-center gap-3 rounded-[var(--sk-radius-lg)] border p-2.5 transition-all ${
                  isSelected
                    ? 'border-[var(--sk-bg-brand)] bg-[var(--sk-bg-brand-soft)] shadow-sm'
                    : 'border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] hover:bg-[var(--sk-bg-subtle)]'
                }`}
              >
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="h-11 w-11 shrink-0 rounded-[var(--sk-radius-sm)] object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate font-display text-xs font-bold text-[var(--sk-text-primary)]">
                    {cat.name}
                  </p>
                  <p className="truncate text-[10px] text-[var(--sk-text-muted)]">
                    {cat.sampleBrands[0]}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">
              {activeMeta ? `${activeMeta.name} Listings` : 'All Category Listings'} (
              {products.length})
            </h2>
            {activeMeta && (
              <Link
                to="/categories"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sk-text-brand)] hover:underline"
              >
                Show all categories <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {loading ? (
            <LoadingState count={4} />
          ) : products.length === 0 ? (
            <EmptyState
              title={`No ${activeMeta?.name || ''} listings yet`}
              description="Be the first seller to publish a verified device in this category."
              action={
                <Link to={`/seller/new?category=${encodeURIComponent(activeMeta?.name || 'Smartphones')}`}>
                  <Button>List a {activeMeta?.name || 'Device'}</Button>
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} onQuickView={setQuickViewProduct} />
              ))}
            </div>
          )}
        </div>
      </div>
      <ProductQuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </PublicLayout>
  );
}

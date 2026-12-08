import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  Heart,
  MapPin,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ErrorState } from '../components/feedback/ErrorState';
import { Skeleton } from '../components/ui/Skeleton';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAppContext } from '../app/providers';
import { formatInr } from '../lib/formatters';
import { listingService } from '../services/listingService';
import { ProductListing } from '../types/product';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { wishlistIds, toggleWishlist, addToCart } = useAppContext();
  const [product, setProduct] = useState<ProductListing | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const found = id ? await listingService.getProductById(id) : undefined;
      if (active) {
        setProduct(found ?? null);
        setActiveImage(0);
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
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <Skeleton className="h-96 lg:col-span-7" />
            <Skeleton className="h-96 lg:col-span-5" />
          </div>
        </div>
      </PublicLayout>
    );
  }

  if (!product) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-3xl px-4 py-16">
          <ErrorState
            title="Product not found"
            description="This listing ID does not exist or has been removed from demo inventory."
            onRetry={() => navigate('/search?kind=product')}
          />
        </div>
      </PublicLayout>
    );
  }

  const wishlisted = wishlistIds.includes(product.id);

  const handleBuyNow = () => {
    addToCart({
      id: `cart-${product.id}`,
      kind: 'product',
      listingId: product.id,
      title: product.title,
      sellerId: product.sellerId,
      sellerName: product.sellerName,
      priceInr: product.priceInr,
      image: product.images[0],
      reportId: product.reportId,
    });
    navigate('/checkout');
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-[var(--sk-text-muted)]">
          <Link to="/" className="hover:text-[var(--sk-text-primary)]">
            Home
          </Link>{' '}
          /{' '}
          <Link to="/search?kind=product" className="hover:text-[var(--sk-text-primary)]">
            Products
          </Link>{' '}
          / <span className="text-[var(--sk-text-primary)]">{product.model}</span>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Gallery */}
          <div className="space-y-4 lg:col-span-7">
            <div className="overflow-hidden rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] shadow-card">
              <img
                src={product.images[activeImage] ?? product.images[0]}
                alt={product.title}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-3">
                {product.images.map((src, idx) => (
                  <button
                    key={src + idx}
                    type="button"
                    onClick={() => setActiveImage(idx)}
                    className={`overflow-hidden rounded-[var(--sk-radius-md)] border-2 ${
                      activeImage === idx
                        ? 'border-[var(--sk-bg-brand)]'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={src} alt="" className="h-16 w-20 object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Specifications */}
            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
              <h2 className="font-display text-lg font-semibold">Specifications</h2>
              <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {Object.entries(product.specs).map(([k, val]) => (
                  <div
                    key={k}
                    className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-subtle)] p-3"
                  >
                    <dt className="text-[11px] font-medium text-[var(--sk-text-muted)]">{k}</dt>
                    <dd className="mt-0.5 text-sm font-medium text-[var(--sk-text-primary)]">
                      {val}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[var(--sk-border-subtle)] pt-5 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
                    Seller-Declared Known Defects
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-[var(--sk-text-secondary)]">
                    {product.knownDefects.map((d) => (
                      <li key={d} className="flex items-start gap-1.5">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sk-warn)]" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
                    Included Accessories
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs text-[var(--sk-text-secondary)]">
                    {product.accessories.map((a) => (
                      <li key={a} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sk-trust)]" />
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Purchase & Trust Column */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral">{product.category}</Badge>
                <Badge tone="brand">Condition: {product.condition}</Badge>
              </div>

              <h1 className="mt-3 font-display text-2xl font-bold text-[var(--sk-text-primary)]">
                {product.title}
              </h1>
              <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">{product.variant}</p>

              <div className="mt-4 flex items-baseline justify-between border-y border-[var(--sk-border-subtle)] py-4">
                <span className="font-display text-3xl font-extrabold tabular-nums text-[var(--sk-text-primary)]">
                  {formatInr(product.priceInr)}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-[var(--sk-text-secondary)]">
                  <MapPin className="h-3.5 w-3.5" /> {product.location}
                </span>
              </div>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <Button fullWidth size="lg" onClick={handleBuyNow}>
                  <ShoppingBag className="h-4 w-4" /> Proceed to Demo Checkout
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      wishlisted ? 'fill-[var(--sk-danger)] text-[var(--sk-danger)]' : ''
                    }`}
                  />
                </Button>
              </div>
            </div>

            {/* Condition Report Card (Separate from Seller Credential) */}
            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold">Condition &amp; Evidence Report</h2>
                <Badge
                  tone={
                    product.reportStatus === 'Active'
                      ? 'trust'
                      : product.reportStatus === 'Human Review'
                      ? 'warn'
                      : 'neutral'
                  }
                >
                  {product.reportStatus}
                </Badge>
              </div>

              {product.reportId ? (
                <>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--sk-text-secondary)]">
                    Report <span className="font-mono font-medium">{product.reportId}</span> separates
                    seller-declared details, seller-tested checks, AI-assisted observations, and
                    unverified hardware limits.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link to={`/reports/${product.reportId}`}>
                      <Button size="sm" variant="secondary">
                        <FileCheck2 className="h-3.5 w-3.5" /> Open Full Report
                      </Button>
                    </Link>
                    <Link to={`/verify/${product.reportId}`}>
                      <Button size="sm" variant="ghost">
                        Verify QR &amp; Hash
                      </Button>
                    </Link>
                  </div>
                </>
              ) : (
                <p className="mt-2 text-xs text-[var(--sk-warn)]">
                  No QuickCheck condition report is attached to this listing yet. Inspect seller
                  evidence carefully before ordering.
                </p>
              )}
            </div>

            {/* Seller Credential Card (Explicitly Separate from Product Condition) */}
            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold">Seller Identity Credential</h2>
                <Badge tone={product.sellerCredentialStatus === 'Active' ? 'trust' : 'warn'}>
                  <ShieldCheck className="h-3 w-3" /> {product.sellerCredentialStatus}
                </Badge>
              </div>
              <p className="mt-2 text-sm font-medium text-[var(--sk-text-primary)]">
                {product.sellerName}
              </p>
              <p className="font-mono text-xs text-[var(--sk-text-muted)]">
                Credential: {product.sellerCredentialId} · IdentityRegistry (Demo)
              </p>
              <p className="mt-2 text-[11px] text-[var(--sk-text-secondary)]">
                A verified seller&apos;s product is not automatically verified. Always inspect the
                product&apos;s own Condition Report.
              </p>
              <Link
                to={`/sellers/${product.sellerId}`}
                className="mt-3 inline-block text-xs font-semibold text-[var(--sk-text-brand)] hover:underline"
              >
                View Seller &amp; Freelancer Profile →
              </Link>
            </div>

            <TrustNoticeBanner kind="trust" />
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

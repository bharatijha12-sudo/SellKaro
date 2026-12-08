import { Heart, MapPin, ShieldCheck, FileCheck2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../../app/providers';
import { formatInr } from '../../lib/formatters';
import { ProductListing } from '../../types/product';
import { Badge } from './Badge';

export function ProductCard({ product }: { product: ProductListing }) {
  const { wishlistIds, toggleWishlist } = useAppContext();
  const wishlisted = wishlistIds.includes(product.id);

  const reportBadge =
    product.reportStatus === 'Active' ? (
      <Badge tone="trust">
        <FileCheck2 className="h-3 w-3" /> Report Ready
      </Badge>
    ) : product.reportStatus === 'Human Review' ? (
      <Badge tone="warn">Human Review</Badge>
    ) : (
      <Badge tone="neutral">No Report</Badge>
    );

  return (
    <article className="group flex flex-col rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-3.5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover">
      <div className="relative overflow-hidden rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-subtle)]">
        <Link to={`/products/${product.id}`} className="block aspect-[4/3] w-full">
          <img
            src={product.images[0]}
            alt={product.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        </Link>
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)]/95 text-[var(--sk-text-primary)] shadow-sm transition-colors hover:bg-[var(--sk-bg-subtle)]"
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-[var(--sk-danger)] text-[var(--sk-danger)]' : ''}`} />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {product.sellerCredentialStatus === 'Active' ? (
          <Badge tone="trust">
            <ShieldCheck className="h-3 w-3" /> Seller ID Active
          </Badge>
        ) : (
          <Badge tone="warn">Credential {product.sellerCredentialStatus}</Badge>
        )}
        {reportBadge}
      </div>

      <Link to={`/products/${product.id}`} className="mt-2.5 block flex-1">
        <h3 className="font-display text-sm font-semibold leading-snug text-[var(--sk-text-primary)] group-hover:text-[var(--sk-text-brand)] line-clamp-2">
          {product.title}
        </h3>
      </Link>

      <div className="mt-2 flex items-center gap-2 text-xs text-[var(--sk-text-secondary)]">
        <span className="font-medium text-[var(--sk-text-primary)]">{product.condition}</span>
        <span aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-1 truncate">
          <MapPin className="h-3 w-3 shrink-0 text-[var(--sk-text-muted)]" />
          {product.location}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[var(--sk-border-subtle)] pt-3">
        <span className="font-display text-lg font-bold tabular-nums text-[var(--sk-text-primary)]">
          {formatInr(product.priceInr)}
        </span>
        <Link
          to={`/products/${product.id}`}
          className="text-xs font-semibold text-[var(--sk-text-brand)] hover:underline"
        >
          Inspect Evidence →
        </Link>
      </div>
    </article>
  );
}

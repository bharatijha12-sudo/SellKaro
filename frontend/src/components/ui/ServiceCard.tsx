import { Clock, Heart, ShieldCheck, Globe } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../../app/providers';
import { formatInr } from '../../lib/formatters';
import { ServiceListing } from '../../types/product';
import { Badge } from './Badge';

export function ServiceCard({ service }: { service: ServiceListing }) {
  const { wishlistIds, toggleWishlist } = useAppContext();
  const wishlisted = wishlistIds.includes(service.id);

  return (
    <article className="group flex flex-col rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-3.5 shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-[var(--sk-border-strong)] hover:shadow-card-hover">
      <div className="relative overflow-hidden rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-subtle)]">
        <Link to={`/services/${service.id}`} className="block aspect-[4/3] w-full">
          <img
            src={service.images[0]}
            alt={service.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
            loading="lazy"
          />
        </Link>
        <span className="absolute left-2.5 top-2.5 rounded-full bg-[var(--sk-bg-dark)]/85 px-2.5 py-0.5 text-[10px] font-semibold text-white">
          {service.category}
        </span>
        <button
          type="button"
          onClick={() => toggleWishlist(service.id)}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)]/95 text-[var(--sk-text-primary)] shadow-sm transition-colors hover:bg-[var(--sk-bg-subtle)]"
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-[var(--sk-danger)] text-[var(--sk-danger)]' : ''}`} />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-semibold text-[var(--sk-text-primary)]">
          {service.freelancerName}
        </span>
        {service.freelancerCredentialStatus === 'Active' ? (
          <Badge tone="trust">
            <ShieldCheck className="h-3 w-3" /> Verified ID
          </Badge>
        ) : (
          <Badge tone="warn">ID {service.freelancerCredentialStatus}</Badge>
        )}
      </div>

      <Link to={`/services/${service.id}`} className="mt-2 block flex-1">
        <h3 className="font-display text-sm font-semibold leading-snug text-[var(--sk-text-primary)] group-hover:text-[var(--sk-text-brand)] line-clamp-2">
          {service.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs text-[var(--sk-text-secondary)]">
          {service.summary}
        </p>
      </Link>

      <div className="mt-2.5 flex items-center gap-2 text-xs text-[var(--sk-text-muted)]">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {service.deliveryDays}d delivery
        </span>
        <span aria-hidden="true">·</span>
        <span className="inline-flex items-center gap-1 truncate">
          <Globe className="h-3 w-3" />
          {service.deliveryMode}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[var(--sk-border-subtle)] pt-3">
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-[var(--sk-text-muted)]">
            Starts at
          </span>
          <span className="font-display text-lg font-bold tabular-nums text-[var(--sk-text-primary)]">
            {formatInr(service.startingPriceInr)}
          </span>
        </div>
        <Link
          to={`/services/${service.id}`}
          className="text-xs font-semibold text-[var(--sk-text-brand)] hover:underline"
        >
          View Packages →
        </Link>
      </div>
    </article>
  );
}

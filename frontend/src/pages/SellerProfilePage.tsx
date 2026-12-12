import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ShieldCheck, MapPin } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { Badge } from '../components/ui/Badge';
import { ProductCard } from '../components/ui/ProductCard';
import { ServiceCard } from '../components/ui/ServiceCard';
import { ErrorState } from '../components/feedback/ErrorState';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { authService } from '../services/authService';
import { listingService } from '../services/listingService';
import { UserProfile } from '../types/auth';
import { MarketplaceListing } from '../types/product';
import { formatDateTime, formatShortHash } from '../lib/formatters';

export function SellerProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<UserProfile | undefined>(
    id ? authService.getUserById(id) : undefined
  );
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    void Promise.all([
      authService.getSellerProfile(id),
      listingService.getListingsBySeller(id),
    ]).then(([sellerRes, items]) => {
      if (sellerRes) setProfile(sellerRes.seller);
      setListings(items);
      setLoading(false);
    });
  }, [id]);

  if (!loading && !profile) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-3xl px-4 py-16">
          <ErrorState title="Profile not found" description="No seller matches this ID." />
        </div>
      </PublicLayout>
    );
  }

  if (!profile) return null;

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card lg:col-span-8">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-2xl font-bold">{profile.name}</h1>
              <span className="font-mono text-xs text-[var(--sk-text-muted)]">{profile.handle}</span>
              <Badge tone={profile.credential.status === 'Active' ? 'trust' : 'warn'}>
                <ShieldCheck className="h-3 w-3" /> Credential {profile.credential.status}
              </Badge>
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--sk-text-secondary)]">
              <MapPin className="h-3.5 w-3.5" /> {profile.city}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[var(--sk-text-secondary)]">{profile.bio}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {profile.specialties.map((s) => (
                <Badge key={s} tone="neutral">
                  {s}
                </Badge>
              ))}
            </div>
          </div>

          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card lg:col-span-4">
            <h2 className="font-display text-sm font-semibold">IdentityRegistry Record</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-[var(--sk-text-muted)]">Credential ID</dt>
                <dd className="font-mono font-medium">{profile.credential.credentialId}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--sk-text-muted)]">Issuer</dt>
                <dd>{profile.credential.issuer}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--sk-text-muted)]">Expires</dt>
                <dd>{formatDateTime(profile.credential.expiresAt)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--sk-text-muted)]">Commitment</dt>
                <dd className="font-mono">{formatShortHash(profile.credential.onChainCommitment)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--sk-text-muted)]">Completed Deliveries</dt>
                <dd>{profile.completedDeliveriesDemo}</dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] text-[var(--sk-text-muted)]">{profile.reliabilityNote}</p>
          </div>
        </div>

        <div className="mt-6">
          <TrustNoticeBanner
            kind="trust"
            customText="Identity credentials are separate from product condition reports. A verified seller's device is not automatically verified."
          />
        </div>

        <h2 className="mt-8 font-display text-xl font-bold">
          Active Listings ({listings.length})
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {listings.map((item) =>
            item.kind === 'product' ? (
              <ProductCard key={item.id} product={item} />
            ) : (
              <ServiceCard key={item.id} service={item} />
            )
          )}
        </div>
      </div>
    </PublicLayout>
  );
}

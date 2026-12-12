import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Film,
  Heart,
  Lock,
  MapPin,
  MessageSquare,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input, TextArea } from '../components/ui/Input';
import { ProductCard } from '../components/ui/ProductCard';
import { SmartVideo } from '../components/ui/SmartVideo';
import { ErrorState } from '../components/feedback/ErrorState';
import { Skeleton } from '../components/ui/Skeleton';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAppContext } from '../app/providers';
import { formatDateTime, formatInr, formatShortHash } from '../lib/formatters';
import { listingService } from '../services/listingService';
import { trustService } from '../services/trustService';
import { ProductListing } from '../types/product';
import { ConditionReport, VerificationResult } from '../types/report';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, wishlistIds, toggleWishlist, addToCart, pushToast } = useAppContext();

  const [product, setProduct] = useState<ProductListing | null>(null);
  const [report, setReport] = useState<ConditionReport | null>(null);
  const [verifyInfo, setVerifyInfo] = useState<VerificationResult | null>(null);
  const [similar, setSimilar] = useState<ProductListing[]>([]);

  const [activeMediaIdx, setActiveMediaIdx] = useState<number>(0);
  const [contactOpen, setContactOpen] = useState(false);
  const [inquirySubject, setInquirySubject] = useState('Question about product condition & report');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const found = id ? await listingService.getProductById(id) : undefined;
      if (!active) return;

      setProduct(found ?? null);
      setActiveMediaIdx(0);
      setLoading(false);

      if (found) {
        const [all, foundReport, foundVerify] = await Promise.all([
          listingService.getAllListings(),
          found.reportId ? trustService.getReportById(found.reportId).catch(() => undefined) : Promise.resolve(undefined),
          found.reportId
            ? trustService.verifyReportReference(found.reportId).catch(() => null)
            : Promise.resolve(null),
        ]);
        if (!active) return;

        setReport(foundReport ?? null);
        setVerifyInfo(foundVerify);

        const related = all
          .filter(
            (x): x is ProductListing =>
              x.kind === 'product' && x.id !== found.id && x.category === found.category
          )
          .slice(0, 4);
        const fallbackRelated =
          related.length > 0
            ? related
            : all
                .filter((x): x is ProductListing => x.kind === 'product' && x.id !== found.id)
                .slice(0, 4);
        setSimilar(fallbackRelated);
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
            description="This listing ID does not exist or has been removed."
            onRetry={() => navigate('/explore')}
          />
        </div>
      </PublicLayout>
    );
  }

  const wishlisted = wishlistIds.includes(product.id);
  const mediaList = product.images || ['/images/phone-studio.jpg'];
  const currentUrl = mediaList[activeMediaIdx] ?? mediaList[0];
  const isUploadedVideo = Boolean(currentUrl && currentUrl.toLowerCase().endsWith('.mp4'));
  const hasUploadedVideo = mediaList.some((m) => m.toLowerCase().endsWith('.mp4'));

  const buildCartPayload = () => ({
    id: `cart-${product.id}`,
    kind: 'product' as const,
    listingId: product.id,
    title: product.title,
    sellerId: product.sellerId,
    sellerName: product.sellerName,
    priceInr: product.priceInr,
    image: mediaList[0],
    reportId: product.reportId,
  });

  const handleSendInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (inquiryMessage.trim().length < 5) return;
    setContactOpen(false);
    setInquiryMessage('');
    pushToast({
      tone: 'neutral',
      title: 'Seller inquiry preview recorded locally',
      description: 'Direct persistent chat messages require a backend messaging endpoint.',
    });
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-[var(--sk-text-muted)]">
          <Link to="/" className="hover:text-[var(--sk-text-primary)]">
            Home
          </Link>{' '}
          /{' '}
          <Link to="/explore" className="hover:text-[var(--sk-text-primary)]">
            Explore
          </Link>{' '}
          /{' '}
          <Link
            to={`/explore?category=${encodeURIComponent(product.category)}`}
            className="hover:text-[var(--sk-text-primary)]"
          >
            {product.category}
          </Link>{' '}
          / <span className="text-[var(--sk-text-primary)]">{product.model}</span>
        </nav>

        {/* SECTION 1: PRODUCT OVERVIEW */}
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12" aria-label="Product overview">
          <div className="space-y-4 lg:col-span-7">
            <div className="relative overflow-hidden rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] shadow-card">
              {isUploadedVideo ? (
                <SmartVideo
                  src={currentUrl}
                  poster={mediaList.find((m) => !m.toLowerCase().endsWith('.mp4')) || '/images/phone-studio.jpg'}
                  alt={product.title}
                  mode="interactive"
                  autoPlay={false}
                  loop
                  muted={false}
                  aspectClassName="aspect-[4/3]"
                />
              ) : (
                <img
                  src={currentUrl}
                  alt={product.title}
                  className="aspect-[4/3] w-full object-cover"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {mediaList.map((src, idx) => {
                const isVid = src.toLowerCase().endsWith('.mp4');
                return (
                  <button
                    key={src + idx}
                    type="button"
                    onClick={() => setActiveMediaIdx(idx)}
                    className={`overflow-hidden rounded-[var(--sk-radius-md)] border-2 transition-all ${
                      activeMediaIdx === idx
                        ? 'border-[var(--sk-bg-brand)]'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    {isVid ? (
                      <div className="flex h-16 w-20 flex-col items-center justify-center bg-[var(--sk-bg-dark)] text-[10px] font-semibold text-white">
                        <Film className="h-4 w-4 mb-1" />
                        Video
                      </div>
                    ) : (
                      <img src={src} alt="" className="h-16 w-20 object-cover" />
                    )}
                  </button>
                );
              })}
              {!hasUploadedVideo && (
                <div className="flex items-center gap-2 rounded-[var(--sk-radius-md)] border border-dashed border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] px-3 py-2 text-[11px] text-[var(--sk-text-muted)]">
                  <Film className="h-3.5 w-3.5 shrink-0" />
                  <span>No product video uploaded by seller</span>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral">{product.category}</Badge>
                <Badge tone="brand">Condition: {product.condition}</Badge>
                {product.flagged && <Badge tone="warn">Flagged Notice</Badge>}
              </div>

              <h1 className="mt-3 font-display text-2xl font-bold text-[var(--sk-text-primary)]">
                {product.title}
              </h1>
              <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
                {product.variant || `${product.brand} ${product.model}`}
              </p>

              {product.description && (
                <p className="mt-3 text-xs leading-relaxed text-[var(--sk-text-secondary)]">
                  {product.description}
                </p>
              )}

              <div className="mt-4 flex items-baseline justify-between border-y border-[var(--sk-border-subtle)] py-4">
                <span className="font-display text-3xl font-extrabold tabular-nums text-[var(--sk-text-primary)]">
                  {formatInr(product.priceInr)}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-[var(--sk-text-secondary)]">
                  <MapPin className="h-3.5 w-3.5" /> {product.location}
                </span>
              </div>

              <div className="mt-5 flex flex-col gap-2.5">
                <Button
                  fullWidth
                  size="lg"
                  onClick={() => {
                    addToCart(buildCartPayload());
                    navigate('/checkout');
                  }}
                >
                  <ShoppingBag className="h-4 w-4" /> Buy Now
                </Button>
                <div className="flex gap-2">
                  <Button
                    fullWidth
                    variant="secondary"
                    size="md"
                    onClick={() => addToCart(buildCartPayload())}
                  >
                    <ShoppingCart className="h-4 w-4" /> Add to Cart
                  </Button>
                  <Button
                    variant="secondary"
                    size="md"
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
                <Button fullWidth variant="ghost" size="sm" onClick={() => setContactOpen(true)}>
                  <MessageSquare className="h-3.5 w-3.5" /> Contact Seller
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* STRUCTURED SECTIONS 2–6 */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* SECTION 2: TECHNICAL SPECIFICATIONS */}
          <section className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
            <Badge tone="neutral">Section 2</Badge>
            <h2 className="mt-2 font-display text-lg font-bold">Technical Specifications</h2>
            <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3">
                <dt className="text-[11px] font-medium text-[var(--sk-text-muted)]">Brand &amp; Model</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[var(--sk-text-primary)]">
                  {product.brand} {product.model}
                </dd>
              </div>
              {product.batteryHealth && (
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3">
                  <dt className="flex items-center gap-1 text-[11px] font-medium text-[var(--sk-text-muted)]">
                    <BatteryCharging className="h-3.5 w-3.5 text-[var(--sk-trust)]" /> Battery Health
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[var(--sk-text-primary)]">
                    {product.batteryHealth}
                  </dd>
                </div>
              )}
              {Object.entries(product.specs).map(([k, val]) => (
                <div key={k} className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3">
                  <dt className="text-[11px] font-medium text-[var(--sk-text-muted)]">{k}</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[var(--sk-text-primary)]">{val}</dd>
                </div>
              ))}
            </dl>
          </section>

          {/* SECTION 3: CONDITION & INSPECTION */}
          <section className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Badge tone="brand">Section 3</Badge>
                <h2 className="mt-2 font-display text-lg font-bold">Condition &amp; AI Inspection</h2>
              </div>
              <Badge tone={product.reportStatus === 'Active' ? 'trust' : 'warn'}>
                {product.reportStatus}
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div>
                <h3 className="font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
                  Known Defects
                </h3>
                <ul className="mt-2 space-y-1.5 text-[var(--sk-text-secondary)]">
                  {product.knownDefects.map((d) => (
                    <li key={d} className="flex items-start gap-1.5">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sk-warn)]" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
                  Included Accessories
                </h3>
                <ul className="mt-2 space-y-1.5 text-[var(--sk-text-secondary)]">
                  {product.accessories.map((a) => (
                    <li key={a} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sk-trust)]" />
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {report && (
              <div className="rounded-[var(--sk-radius-md)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-3 text-xs space-y-1.5">
                <p className="flex items-center gap-1.5 font-semibold text-[var(--sk-text-primary)]">
                  <Cpu className="h-3.5 w-3.5 text-[var(--sk-text-brand)]" />
                  AI Screening Observations
                </p>
                {report.aiObservation.findings.map((f) => (
                  <p key={f.id} className="text-[var(--sk-text-secondary)]">
                    <span className="font-semibold">{f.area}:</span> {f.observation}
                  </p>
                ))}
              </div>
            )}
          </section>

          {/* SECTION 4: SELLER INFORMATION */}
          <section className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <Badge tone="neutral">Section 4</Badge>
                <h2 className="mt-2 font-display text-lg font-bold">Seller Information</h2>
              </div>
              <Badge tone={product.sellerCredentialStatus === 'Active' ? 'trust' : 'warn'}>
                <ShieldCheck className="h-3 w-3" /> Credential {product.sellerCredentialStatus}
              </Badge>
            </div>
            <p className="text-base font-bold text-[var(--sk-text-primary)]">{product.sellerName}</p>
            <p className="font-mono text-xs text-[var(--sk-text-muted)]">
              Credential ID: {product.sellerCredentialId} · Registry: IdentityRegistry · Location:{' '}
              {product.location}
            </p>
            <p className="text-xs leading-relaxed text-[var(--sk-text-secondary)]">
              Seller identity status is independent from the physical device inspection. Always inspect
              the listing&apos;s own Condition Report before purchasing.
            </p>
            <Link
              to={`/sellers/${product.sellerId}`}
              className="inline-block text-xs font-semibold text-[var(--sk-text-brand)] hover:underline"
            >
              View Seller Public Profile &amp; Active Listings →
            </Link>
          </section>

          {/* SECTION 5: EVIDENCE & BLOCKCHAIN VERIFICATION */}
          <section className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Badge tone="trust">Section 5</Badge>
                <h2 className="mt-2 font-display text-lg font-bold">Evidence &amp; Verification</h2>
              </div>
              <QrCode className="h-5 w-5 text-[var(--sk-text-brand)]" />
            </div>

            {product.reportId ? (
              <>
                <dl className="grid grid-cols-1 gap-2 rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--sk-text-muted)]">Condition Report ID</dt>
                    <dd className="font-mono font-semibold">{product.reportId}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--sk-text-muted)]">SHA-256 Evidence Hash</dt>
                    <dd className="font-mono">
                      {verifyInfo?.registeredHash
                        ? formatShortHash(verifyInfo.registeredHash)
                        : report?.blockchainProof.reportHash
                        ? formatShortHash(report.blockchainProof.reportHash)
                        : 'Unavailable'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[var(--sk-text-muted)]">Blockchain Status</dt>
                    <dd className={`font-semibold ${verifyInfo?.onChainVerified ? 'text-[var(--sk-trust)]' : 'text-[var(--sk-warn)]'}`}>
                      {verifyInfo?.onChainVerified
                        ? 'On-Chain Match Confirmed'
                        : verifyInfo?.localHashMatches
                        ? 'Local SHA-256 Match (Hardhat Offline)'
                        : verifyInfo?.hashMatches
                        ? 'Demo Match'
                        : 'Pending / Unverified'}
                    </dd>
                  </div>
                  {(verifyInfo?.anchoredAt || report?.blockchainProof.anchoredAt) && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-[var(--sk-text-muted)]">Timestamp</dt>
                      <dd>{formatDateTime(verifyInfo?.anchoredAt || report?.blockchainProof.anchoredAt || '')}</dd>
                    </div>
                  )}
                </dl>

                <div className="flex flex-wrap gap-2">
                  <Link to={`/reports/${product.reportId}`}>
                    <Button size="sm" variant="secondary">
                      <FileCheck2 className="h-3.5 w-3.5" /> Open Full Report
                    </Button>
                  </Link>
                  <Link to={`/verify/${product.reportId}`}>
                    <Button size="sm">
                      <QrCode className="h-3.5 w-3.5" /> QR &amp; Hash Verifier
                    </Button>
                  </Link>
                </div>
              </>
            ) : (
              <p className="text-xs text-[var(--sk-warn)]">
                No Condition Report has been generated for this listing yet. Do not treat this listing
                as AI-screened or hash-verified.
              </p>
            )}
          </section>
        </div>

        {/* SECTION 6: TRANSACTION PROTECTION */}
        <section className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
          <Badge tone="neutral">Section 6</Badge>
          <h2 className="mt-2 font-display text-lg font-bold">Transaction Protection</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs">
            <div className="flex items-start gap-2.5 rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3.5">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sk-text-brand)]" />
              <div>
                <p className="font-semibold">Delivery OTP Handover</p>
                <p className="mt-0.5 text-[var(--sk-text-secondary)]">
                  Orders record dispatch milestones and require buyer OTP confirmation in
                  TransactionRegistry on receipt.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sk-trust)]" />
              <div>
                <p className="font-semibold">48-Hour Inspection Window</p>
                <p className="mt-0.5 text-[var(--sk-text-secondary)]">
                  Compare received condition and specs against the SHA-256 baseline report before
                  raising a claim.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sk-warn)]" />
              <div>
                <p className="font-semibold">Human-Governed Disputes</p>
                <p className="mt-0.5 text-[var(--sk-text-secondary)]">
                  Buyers upload mismatch photos; human reviewers adjudicate cases in DisputeRegistry.
                </p>
              </div>
            </div>
          </div>
        </section>

        <TrustNoticeBanner kind="trust" />

        {/* Similar Products */}
        {similar.length > 0 && (
          <section className="border-t border-[var(--sk-border-subtle)] pt-8">
            <h2 className="font-display text-xl font-bold text-[var(--sk-text-primary)]">
              Similar Devices
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {similar.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      <Modal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        title={`Contact ${product.sellerName}`}
      >
        <form onSubmit={handleSendInquiry} className="space-y-4">
          <p className="text-xs text-[var(--sk-text-secondary)]">
            From: <span className="font-semibold">{user?.name || 'Visitor'}</span> · Device:{' '}
            <span className="font-semibold">{product.model}</span>
          </p>
          <Input
            label="Subject"
            value={inquirySubject}
            onChange={(e) => setInquirySubject(e.target.value)}
          />
          <TextArea
            label="Message"
            value={inquiryMessage}
            onChange={(e) => setInquiryMessage(e.target.value)}
            placeholder="Ask about battery usage, original accessories, or pickup..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setContactOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Preview Inquiry
            </Button>
          </div>
        </form>
      </Modal>
    </PublicLayout>
  );
}

import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Cpu,
  FileCheck2,
  Lock,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  UploadCloud,
  UserCheck,
  Briefcase,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { ProductCard } from '../components/ui/ProductCard';
import { ServiceCard } from '../components/ui/ServiceCard';
import { ProductQuickViewModal } from '../components/ui/ProductQuickViewModal';
import { SmartVideo } from '../components/ui/SmartVideo';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { LoadingState } from '../components/feedback/LoadingState';
import { ErrorState } from '../components/feedback/ErrorState';
import { listingService } from '../services/listingService';
import { ProductListing, ServiceListing } from '../types/product';
import {
  ELECTRONICS_CATEGORIES_META,
  HERO_MEDIA,
} from '../config/constants';

const FEATURED_HOME_CATEGORIES = ELECTRONICS_CATEGORIES_META.slice(0, 8);

const WORKFLOW_PREVIEW = {
  buyer: [
    'Discover checked products & freelance services',
    'Inspect seller credential & IdentityRegistry state',
    'Review condition photos, videos & SHA-256 report',
    'Place order & confirm receipt via handover OTP',
  ],
  seller: [
    'Complete seller onboarding & identity check',
    'Enter specs, condition & upload photos/video',
    'Screen media via OpenCV & AI QuickCheck',
    'Anchor SHA-256 report hash & publish listing',
  ],
  freelancer: [
    'Create freelancer profile with skills & portfolio',
    'Complete identity verification credentials',
    'Publish tiered service packages & deliverables',
    'Deliver staged milestones & complete handover',
  ],
} as const;

const FAQ_ITEMS = [
  {
    q: 'What does SellKaro verify vs. what stays off-chain?',
    a: 'Personal information, phone numbers, addresses, and uploaded photos stay off-chain. Only non-PII credential statuses, SHA-256 condition report hashes, and milestone/dispute identifiers are anchored on-chain.',
  },
  {
    q: 'Does SellKaro guarantee a second-hand gadget is 100% defect-free?',
    a: 'Never. Every Condition Report separates Seller-Declared defects, Seller-Tested checks, AI Photo Screening, and Explicitly Unverified Hardware Limits (such as internal motherboard wear or liquid damage indicators).',
  },
  {
    q: 'How do freelance services fit into SellKaro?',
    a: 'Freelancers create profiles with skills and portfolios, offer multi-tier service packages (such as UI/UX, Web Development, or Smart Contract Audits), and track milestone delivery cleanly.',
  },
  {
    q: 'How does signing in and role-based onboarding work?',
    a: 'New visitors browse unauthenticated until choosing Sign In or Get Started. Registration lets you pick Buyer, Seller, or Freelancer with dedicated onboarding steps routed to your role dashboard.',
  },
];

export function HomePage() {
  const [products, setProducts] = useState<ProductListing[]>([]);
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [heroSearch, setHeroSearch] = useState('');
  const [quickViewProduct, setQuickViewProduct] = useState<ProductListing | null>(null);
  const [flowRole, setFlowRole] = useState<'buyer' | 'seller' | 'freelancer'>('buyer');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const navigate = useNavigate();

  const loadListings = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await listingService.getAllListings();
      setProducts(data.filter((x): x is ProductListing => x.kind === 'product'));
      setServices(data.filter((x): x is ServiceListing => x.kind === 'service'));
    } catch {
      setError('Could not load marketplace listings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadListings();
  }, []);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/explore?q=${encodeURIComponent(heroSearch.trim())}`);
  };

  const trendingProducts = products.slice(0, 8);

  return (
    <PublicLayout>
      {/* 3. HERO SECTION — Editorial Split Layout with Studio Showcase */}
      <section
        className="border-b border-[var(--sk-border-subtle)]"
        style={{ background: 'var(--sk-hero-surface)' }}
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-6"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">Second-Hand Electronics + Freelance Services</Badge>
              <Badge tone="trust">
                <ShieldCheck className="h-3 w-3" /> Evidence &amp; Transparency First
              </Badge>
            </div>

            <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-[var(--sk-text-primary)] sm:text-5xl sm:leading-[1.1]">
              Pre-loved products.{' '}
              <span className="font-editorial italic font-semibold text-[var(--sk-text-brand)]">
                Verified people.
              </span>{' '}
              Transactions you can trust.
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--sk-text-secondary)]">
              Discover quality-checked second-hand electronics and connect with skilled
              freelancers. Every transaction is designed around transparency, evidence and trust.
            </p>

            {/* Quick Search */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-6 max-w-xl rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-1.5 shadow-card"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sk-text-muted)]" />
                  <input
                    type="search"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="Search smartphones, laptops, cameras, or skills..."
                    aria-label="Search SellKaro marketplace"
                    className="h-10 w-full bg-transparent pl-10 pr-3 text-sm text-[var(--sk-text-primary)] placeholder:text-[var(--sk-text-muted)] focus:outline-none"
                  />
                </div>
                <Button type="submit" size="md">
                  Search
                </Button>
              </div>
            </form>

            {/* 3 Hero CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to="/explore">
                <Button size="lg">
                  Explore Marketplace <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/sell">
                <Button variant="secondary" size="lg">
                  <UploadCloud className="h-4 w-4" /> Sell Your Product
                </Button>
              </Link>
              <Link to="/services">
                <Button variant="ghost" size="lg">
                  <Briefcase className="h-4 w-4" /> Explore Services
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* Editorial Right Column: Hero Showcase Media + Live Trust Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="sk-pedestal-stage lg:col-span-6"
          >
            <div className="sk-pedestal-card overflow-hidden rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-3.5">
              <div className="relative overflow-hidden rounded-[var(--sk-radius-lg)] bg-[var(--sk-bg-dark)]">
                <SmartVideo
                  src={HERO_MEDIA.videoSrc}
                  poster={HERO_MEDIA.poster}
                  alt={HERO_MEDIA.alt}
                  mode="hero-ambient"
                  autoPlay
                  loop
                  muted
                  aspectClassName="aspect-[16/10]"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white">
                    <span className="font-mono font-semibold tracking-wide">
                      EVIDENCE ARCHIVE · SHA-256 + OPENCV
                    </span>
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-medium backdrop-blur-sm">
                      Buy &amp; Sell With Proof
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-subtle)] px-2.5 py-2">
                  <span className="block text-[10px] text-[var(--sk-text-muted)]">Identity Layer</span>
                  <span className="font-semibold text-[var(--sk-text-primary)]">Buyer · Seller · Pro</span>
                </div>
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-subtle)] px-2.5 py-2">
                  <span className="block text-[10px] text-[var(--sk-text-muted)]">Media Check</span>
                  <span className="font-semibold text-[var(--sk-text-primary)]">OpenCV + QuickCheck</span>
                </div>
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-subtle)] px-2.5 py-2">
                  <span className="block text-[10px] text-[var(--sk-text-muted)]">Record Proof</span>
                  <span className="font-semibold text-[var(--sk-text-brand)]">SHA-256 QR Check</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 4. FEATURED CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8" aria-labelledby="categories-heading">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="brand">Curated Electronics Categories</Badge>
            <h2
              id="categories-heading"
              className="mt-2 font-display text-2xl font-bold text-[var(--sk-text-primary)] sm:text-3xl"
            >
              Featured Categories
            </h2>
            <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
              Shop structured second-hand hardware with seller disclosures and condition evidence.
            </p>
          </div>
          <Link to="/explore" className="text-xs font-semibold text-[var(--sk-text-brand)] hover:underline">
            View all categories →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {FEATURED_HOME_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              to={`/categories/${cat.slug}`}
              className="group flex flex-col overflow-hidden rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-3 shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-[var(--sk-bg-brand)] hover:shadow-card-hover"
            >
              <div className="overflow-hidden rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-subtle)]">
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              </div>
              <p className="mt-2.5 font-display text-sm font-bold text-[var(--sk-text-primary)] group-hover:text-[var(--sk-text-brand)]">
                {cat.shortLabel || cat.name}
              </p>
              <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--sk-text-muted)]">
                {cat.tagline}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. TRENDING PRODUCTS (Real Backend Data) */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8" aria-labelledby="trending-heading">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="trust">Live Marketplace Inventory</Badge>
            <h2
              id="trending-heading"
              className="mt-2 font-display text-2xl font-bold text-[var(--sk-text-primary)] sm:text-3xl"
            >
              Trending Products
            </h2>
            <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
              Pre-owned devices backed by seller identity status, condition photos, and SHA-256
              condition reports.
            </p>
          </div>
          <Link to="/explore" className="text-xs font-semibold text-[var(--sk-text-brand)] hover:underline">
            Explore full marketplace →
          </Link>
        </div>

        {loading ? (
          <LoadingState count={4} />
        ) : error ? (
          <ErrorState description={error} onRetry={loadListings} />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {trendingProducts.map((p) => (
              <ProductCard key={p.id} product={p} onQuickView={setQuickViewProduct} showCompare />
            ))}
          </div>
        )}
      </section>

      {/* 6. HOW SELLKARO WORKS (Contrast Surface Band) */}
      <section className="border-y border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <Badge tone="brand">Three Verified Tracks</Badge>
              <h2 className="mt-2 font-display text-2xl font-bold text-[var(--sk-text-primary)] sm:text-3xl">
                How SellKaro Works
              </h2>
              <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
                Switch between Buyer, Seller, and Freelancer journeys to preview each workflow.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['buyer', 'For Buyers'],
                  ['seller', 'For Sellers'],
                  ['freelancer', 'For Freelancers'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFlowRole(key)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                    flowRole === key
                      ? 'bg-[var(--sk-bg-brand)] text-white'
                      : 'border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_PREVIEW[flowRole].map((stepText, idx) => (
              <div
                key={stepText}
                className="relative rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-5 shadow-card"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--sk-bg-brand-soft)] font-mono text-xs font-bold text-[var(--sk-text-brand)]">
                  0{idx + 1}
                </span>
                <p className="mt-3 font-display text-sm font-bold text-[var(--sk-text-primary)]">
                  {stepText}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 text-right">
            <Link to="/how-it-works" className="text-xs font-semibold text-[var(--sk-text-brand)] hover:underline">
              Explore full interactive How It Works diagrams →
            </Link>
          </div>
        </div>
      </section>

      {/* 7. WHY TRUST SELLKARO + 8. AI INSPECTION + 9. BLOCKCHAIN SHOWCASE */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
            <UserCheck className="h-6 w-6 text-[var(--sk-text-brand)]" />
            <h2 className="mt-4 font-display text-lg font-bold">Why Trust SellKaro</h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--sk-text-secondary)]">
              Participant identity status is displayed separately from device inspection results.
              Known cosmetic blemishes and unverified internal components are disclosed honestly—never
              hidden behind generic &ldquo;100% verified&rdquo; labels.
            </p>
            <Link to="/trust" className="mt-4 inline-block text-xs font-semibold text-[var(--sk-text-brand)] hover:underline">
              See Trust Architecture →
            </Link>
          </div>

          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
            <Cpu className="h-6 w-6 text-[var(--sk-text-brand)]" />
            <h2 className="mt-4 font-display text-lg font-bold">AI-Powered Inspection Screening</h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--sk-text-secondary)]">
              Python OpenCV evaluates sharpness, exposure, glare, and duplicate uploads before Vision
              AI (or honest offline fallback) screens OCR consistency and flags uncertain images for
              human review.
            </p>
            <Link to="/quickcheck/SK-P-1042" className="mt-4 inline-block text-xs font-semibold text-[var(--sk-text-brand)] hover:underline">
              Inspect QuickCheck Flow →
            </Link>
          </div>

          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
            <QrCode className="h-6 w-6 text-[var(--sk-trust)]" />
            <h2 className="mt-4 font-display text-lg font-bold">Blockchain Evidence Anchoring</h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--sk-text-secondary)]">
              Each Condition Report generates a canonical SHA-256 digest anchored on ProductRegistry.
              Buyers scan a QR code to check data integrity—keeping personal data and photos off-chain.
            </p>
            <Link to="/verify/SK-R-9042" className="mt-4 inline-block text-xs font-semibold text-[var(--sk-text-brand)] hover:underline">
              Verify Sample Report →
            </Link>
          </div>
        </div>

        {/* 9B. Visual Pipeline Banner */}
        <div className="rounded-[var(--sk-radius-xl)] bg-[var(--sk-bg-dark)] p-6 text-[var(--sk-text-inverse)] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--sk-bg-secondary)]">
                TAMPER-EVIDENT EVIDENCE PIPELINE
              </span>
              <h3 className="mt-1 font-display text-xl font-bold">
                Identity → Evidence Media → AI Screening → Report Hash → Delivery OTP
              </h3>
            </div>
            <Link to="/trust">
              <Button size="sm">Inspect Architecture</Button>
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 text-xs sm:grid-cols-5">
            {[
              { icon: UserCheck, label: '1. IdentityRegistry', sub: 'Non-PII status' },
              { icon: UploadCloud, label: '2. Photos & Video', sub: 'Stored off-chain' },
              { icon: Cpu, label: '3. OpenCV + AI', sub: 'Flags uncertainties' },
              { icon: FileCheck2, label: '4. SHA-256 Digest', sub: 'ProductRegistry anchor' },
              { icon: Truck, label: '5. Delivery OTP', sub: '48h Dispute window' },
            ].map((node) => {
              const Icon = node.icon;
              return (
                <div key={node.label} className="rounded-[var(--sk-radius-md)] border border-white/15 bg-white/5 p-3">
                  <Icon className="h-4 w-4 text-[var(--sk-bg-secondary)]" />
                  <p className="mt-2 font-semibold">{node.label}</p>
                  <p className="text-[11px] text-white/70">{node.sub}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. FEATURED FREELANCE SERVICES */}
      {!loading && services.length > 0 && (
        <section className="border-y border-[var(--sk-border-subtle)] bg-[var(--sk-bg-subtle)]/60 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <Badge tone="dark">Freelance Marketplace</Badge>
                <h2 className="mt-2 font-display text-2xl font-bold text-[var(--sk-text-primary)] sm:text-3xl">
                  Featured Freelance Services
                </h2>
                <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
                  Hire verified web developers, UI/UX designers, smart contract auditors, and
                  creative specialists with clear milestones.
                </p>
              </div>
              <Link to="/services" className="text-xs font-semibold text-[var(--sk-text-brand)] hover:underline">
                Browse all services →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.slice(0, 3).map((svc) => (
                <ServiceCard key={svc.id} service={svc} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 11. BUYER, SELLER & FREELANCER BENEFITS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <Badge tone="brand">Built For Every Role</Badge>
          <h2 className="mt-2 font-display text-2xl font-bold text-[var(--sk-text-primary)] sm:text-3xl">
            Clear advantages across the marketplace
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
            <h3 className="font-display text-lg font-bold">Buyer Benefits</h3>
            <ul className="mt-4 space-y-2.5 text-xs text-[var(--sk-text-secondary)]">
              {[
                'Inspect battery health, defects, and seller test checklists before ordering.',
                'Verify SHA-256 report hashes on-chain to catch post-listing edits.',
                'Confirm receipt via Delivery OTP with a 48-hour evidence dispute window.',
                'Compare devices side-by-side in the Explore Marketplace.',
              ].map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sk-trust)]" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
            <h3 className="font-display text-lg font-bold">Seller &amp; Freelancer Benefits</h3>
            <ul className="mt-4 space-y-2.5 text-xs text-[var(--sk-text-secondary)]">
              {[
                'Guided 10-step listing workflow with photo & product video uploads.',
                'Automated OpenCV quality warnings before publishing so buyers trust your photos.',
                'Freelancers showcase skills, portfolios, and multi-tier delivery milestones.',
                'Dedicated dashboards to manage listings, services, dispatch, and credentials.',
              ].map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sk-text-brand)]" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 13. FAQ + 14. FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8 space-y-12">
        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-[var(--sk-text-primary)]">
              Frequently Asked Questions
            </h2>
            <Link to="/faq" className="text-xs font-semibold text-[var(--sk-text-brand)] hover:underline">
              Read all FAQs →
            </Link>
          </div>
          <div className="mt-5 divide-y divide-[var(--sk-border-subtle)]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                    aria-expanded={isOpen}
                  >
                    <span className="font-display text-sm font-semibold text-[var(--sk-text-primary)]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--sk-text-muted)] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2 text-xs leading-relaxed text-[var(--sk-text-secondary)]">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 14. Final Editorial CTA */}
        <div className="flex flex-col items-start justify-between gap-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-sage)] p-8 sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-xl">
            <Lock className="h-5 w-5 text-[var(--sk-text-brand)]" />
            <h2 className="mt-2 font-display text-2xl font-bold text-[var(--sk-text-primary)] sm:text-3xl">
              Ready to buy or sell with transparent proof?
            </h2>
            <p className="mt-1.5 text-sm text-[var(--sk-text-secondary)]">
              Create your Buyer, Seller, or Freelancer account or browse verified listings right now.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/register">
              <Button size="lg">Get Started Free</Button>
            </Link>
            <Link to="/explore">
              <Button variant="secondary" size="lg">
                Explore Marketplace
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <ProductQuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </PublicLayout>
  );
}

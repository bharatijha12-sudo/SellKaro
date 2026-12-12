import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Film,
  PackageCheck,
  QrCode,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  UploadCloud,
  UserCheck,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

const BUYER_STEPS = [
  {
    num: 1,
    icon: Search,
    title: 'Discover',
    desc: 'Browse quality-checked second-hand electronics across categories and explore freelance service packages.',
    tag: 'Explore & Search',
  },
  {
    num: 2,
    icon: UserCheck,
    title: 'Check the seller',
    desc: 'Review the seller or freelancer’s public profile, KYC credential status (Active, Pending, Unverified), and history.',
    tag: 'IdentityRegistry',
  },
  {
    num: 3,
    icon: FileCheck2,
    title: 'Inspect evidence',
    desc: 'Examine high-res photographs, product videos, battery health disclosures, AI Condition Reports, and SHA-256 verification records.',
    tag: '4-Layer Report',
  },
  {
    num: 4,
    icon: ShoppingBag,
    title: 'Purchase',
    desc: 'Confirm delivery PIN code and map pin, then proceed through the supported checkout workflow.',
    tag: 'TransactionRegistry',
  },
  {
    num: 5,
    icon: Truck,
    title: 'Confirm handover',
    desc: 'Verify physical condition against the report and complete handover using the supported Delivery OTP and 48-hour dispute window.',
    tag: 'OTP & Disputes',
  },
];

const SELLER_STEPS = [
  {
    num: 1,
    icon: UserCheck,
    title: 'Register & verify identity',
    desc: 'Choose Seller during onboarding, verify contact OTP, and submit required KYC reference details.',
    tag: 'Identity Credential',
  },
  {
    num: 2,
    icon: PackageCheck,
    title: 'Create a product listing',
    desc: 'Enter device category, brand, model, technical specs, battery health, and honest known defects.',
    tag: 'Steps 1–4',
  },
  {
    num: 3,
    icon: Film,
    title: 'Upload photos & videos',
    desc: 'Upload natural light photos and short MP4 hardware walkthrough videos via backend media storage.',
    tag: 'Steps 5–6',
  },
  {
    num: 4,
    icon: Cpu,
    title: 'AI condition screening',
    desc: 'OpenCV checks image sharpness, exposure, glare, and duplicates before AI flags mismatches for human review.',
    tag: 'Step 7',
  },
  {
    num: 5,
    icon: QrCode,
    title: 'Generate report & hash',
    desc: 'Compile a structured Condition Report with explicit unverified limits and anchor its SHA-256 digest on-chain.',
    tag: 'Steps 8–9',
  },
  {
    num: 6,
    icon: CheckCircle2,
    title: 'Publish verified listing',
    desc: 'Review the complete evidence summary and publish your listing live to buyers.',
    tag: 'Step 10',
  },
];

const FREELANCER_STEPS = [
  {
    num: 1,
    icon: Briefcase,
    title: 'Create freelancer profile',
    desc: 'Select Freelancer on registration to highlight your core skills, portfolio links, and years of experience.',
    tag: 'Profile Setup',
  },
  {
    num: 2,
    icon: ShieldCheck,
    title: 'Complete verification',
    desc: 'Verify mobile/email OTP and submit identity credentials so clients see verified participant status.',
    tag: 'IdentityRegistry',
  },
  {
    num: 3,
    icon: UploadCloud,
    title: 'Publish services & portfolio',
    desc: 'Define service categories (Web Dev, UI/UX, Audits, Design, Video) with fixed INR packages and SLA timelines.',
    tag: '/services',
  },
  {
    num: 4,
    icon: ShoppingBag,
    title: 'Receive client orders',
    desc: 'Accept milestone-backed service bookings from buyers directly inside your Freelancer Dashboard.',
    tag: 'Order Management',
  },
  {
    num: 5,
    icon: Sparkles,
    title: 'Complete milestones',
    desc: 'Deliver scoped design systems, code reviews, or content assets stage by stage with transparent progress.',
    tag: 'Milestone Delivery',
  },
  {
    num: 6,
    icon: CheckCircle2,
    title: 'Handover & review',
    desc: 'Complete final deliverable sign-off through the supported handover and dispute resolution workflow.',
    tag: 'Handover & Reviews',
  },
];

export function HowItWorksPage() {
  const [activeTrack, setActiveTrack] = useState<'all' | 'buyers' | 'sellers' | 'freelancers'>('all');

  const showBuyers = activeTrack === 'all' || activeTrack === 'buyers';
  const showSellers = activeTrack === 'all' || activeTrack === 'sellers';
  const showFreelancers = activeTrack === 'all' || activeTrack === 'freelancers';

  return (
    <PublicLayout>
      {/* Visual Hero Banner */}
      <section className="border-b border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <Badge tone="brand">Interactive Workflow Guide</Badge>
            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
              How SellKaro Works
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--sk-text-secondary)]">
              SellKaro aligns Buyers, Electronics Sellers, and Freelancers around clear disclosures,
              multimedia evidence, AI quality screening, and tamper-evident hashes.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {(
                [
                  ['all', 'Show All 3 Tracks'],
                  ['buyers', 'A. Buyers (5 Steps)'],
                  ['sellers', 'B. Sellers (6 Steps)'],
                  ['freelancers', 'C. Freelancers (6 Steps)'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTrack(id)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                    activeTrack === id
                      ? 'bg-[var(--sk-bg-brand)] text-white shadow-sm'
                      : 'border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Visual Process Illustration Diagram Card */}
          <div className="lg:col-span-5">
            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-4 shadow-card">
              <img
                src="/images/hero-editorial-devices.jpg"
                alt="Verified second-hand devices and freelance showcase"
                className="aspect-[16/10] w-full rounded-[var(--sk-radius-lg)] object-cover"
              />
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--sk-text-primary)]">
                  Evidence-First End-to-End Lifecycle
                </span>
                <Link to="/trust" className="font-semibold text-[var(--sk-text-brand)] hover:underline">
                  Trust Diagram →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-16">
        {/* SECTION A — BUYERS */}
        {showBuyers && (
          <section aria-labelledby="track-buyers">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <Badge tone="trust">Section A · Buyers</Badge>
                <h2 id="track-buyers" className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                  Buying With Evidence &amp; Delivery Protection
                </h2>
              </div>
              <Link to="/explore">
                <Button size="sm" variant="secondary">
                  Explore Marketplace <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>

            <div className="relative grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {BUYER_STEPS.map((st, idx) => {
                const Icon = st.icon;
                return (
                  <motion.div
                    key={st.num}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.25, delay: idx * 0.05 }}
                    className="relative flex flex-col rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--sk-bg-brand-soft)] font-mono text-xs font-bold text-[var(--sk-text-brand)]">
                        0{st.num}
                      </span>
                      <Icon className="h-5 w-5 text-[var(--sk-trust)]" />
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold text-[var(--sk-text-primary)]">
                      {st.title}
                    </h3>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[var(--sk-text-secondary)]">
                      {st.desc}
                    </p>
                    <span className="mt-4 inline-block font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
                      {st.tag}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </section>
        )}

        {/* SECTION B — SELLERS */}
        {showSellers && (
          <section
            aria-labelledby="track-sellers"
            className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-sage)]/55 p-6 sm:p-8"
          >
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <Badge tone="brand">Section B · Sellers</Badge>
                <h2 id="track-sellers" className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                  Selling Electronics With Verified Evidence
                </h2>
              </div>
              <Link to="/sell">
                <Button size="sm">
                  Start 10-Step Sell Workflow <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SELLER_STEPS.map((st, idx) => {
                const Icon = st.icon;
                return (
                  <motion.div
                    key={st.num}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.25, delay: idx * 0.04 }}
                    className="flex items-start gap-4 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-brand)] text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[var(--sk-text-brand)]">
                          STEP 0{st.num}
                        </span>
                        <Badge tone="neutral">{st.tag}</Badge>
                      </div>
                      <h3 className="mt-1 font-display text-sm font-bold text-[var(--sk-text-primary)]">
                        {st.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--sk-text-secondary)]">
                        {st.desc}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>
        )}

        {/* SECTION C — FREELANCERS */}
        {showFreelancers && (
          <section aria-labelledby="track-freelancers">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <Badge tone="dark">Section C · Freelancers</Badge>
                <h2 id="track-freelancers" className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                  Offering Verified Freelance Services
                </h2>
              </div>
              <Link to="/services">
                <Button size="sm" variant="secondary">
                  Explore Freelance Services <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FREELANCER_STEPS.map((st, idx) => {
                const Icon = st.icon;
                return (
                  <motion.div
                    key={st.num}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.25, delay: idx * 0.04 }}
                    className="flex flex-col rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[var(--sk-text-brand)]">
                        STEP 0{st.num}
                      </span>
                      <Icon className="h-4 w-4 text-[var(--sk-text-brand)]" />
                    </div>
                    <h3 className="mt-2.5 font-display text-base font-bold text-[var(--sk-text-primary)]">
                      {st.title}
                    </h3>
                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[var(--sk-text-secondary)]">
                      {st.desc}
                    </p>
                    <span className="mt-3 font-mono text-[10px] text-[var(--sk-text-muted)]">
                      {st.tag}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </section>
        )}

        {/* Bottom Cross-Navigation CTA */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--sk-radius-xl)] bg-[var(--sk-bg-dark)] p-6 text-white sm:p-8">
          <div>
            <h2 className="font-display text-xl font-bold">Ready to experience the workflow live?</h2>
            <p className="mt-1 text-xs text-white/75">
              Create your role account or inspect a live blockchain-verified Condition Report.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/register">
              <Button size="md">Create Account</Button>
            </Link>
            <Link to="/verify/SK-R-9042">
              <Button variant="secondary" size="md">
                Open Hash Verifier
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

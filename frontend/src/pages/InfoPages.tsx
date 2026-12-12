import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Cpu,
  FileCheck2,
  Gavel,
  QrCode,
  ShieldCheck,
  Truck,
  UserCheck,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { trustService } from '../services/trustService';

export function AboutPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div>
          <Badge tone="trust">About SellKaro</Badge>
          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Buy with confidence. Sell with evidence.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[var(--sk-text-secondary)]">
            SellKaro is an evidence-backed second-hand electronics marketplace built for honest
            transparency. Instead of vague &ldquo;100% verified&rdquo; badges, every listing clearly
            separates participant identity, seller-declared specs, seller-tested checks, AI-assisted
            photo screening, and explicitly unverified internal hardware limits.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {[
            {
              title: 'Zero Hidden PII On-Chain',
              body: 'Names, phone numbers, KYC documents, and delivery addresses stay off-chain. Smart contracts anchor only hashes, IDs, and status transitions.',
            },
            {
              title: 'Honest AI Boundaries',
              body: 'OpenCV and Vision AI inspect photo quality and visible OCR text—they never claim to diagnose internal motherboard or battery chemistry faults.',
            },
            {
              title: 'Human-Governed Disputes',
              body: 'AI and smart contracts never auto-decide disputes. Trained human reviewers evaluate unboxing evidence against the baseline Condition Report.',
            },
          ].map((c) => (
            <div
              key={c.title}
              className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card"
            >
              <h2 className="font-display text-base font-bold">{c.title}</h2>
              <p className="mt-2 text-xs leading-relaxed text-[var(--sk-text-secondary)]">{c.body}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/search?kind=product">
            <Button>Explore Electronics</Button>
          </Link>
          <Link to="/how-it-works">
            <Button variant="secondary">See 5-Step Workflow</Button>
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}

export function HowItWorksPage() {
  const steps = [
    {
      icon: UserCheck,
      title: '1. Participant Verification & IdentityRegistry',
      body: 'Buyers and sellers verify via OTP and submit demo KYC. Only non-PII credential commitments and Active/Pending/Revoked statuses are stored in IdentityRegistry.',
    },
    {
      icon: Cpu,
      title: '2. Evidence Upload & AI QuickCheck',
      body: 'Sellers upload clear device photos and complete a 6-point functional checklist. OpenCV screens sharpness, glare, brightness, and duplicates before Vision AI checks OCR consistency.',
    },
    {
      icon: FileCheck2,
      title: '3. 4-Layer Condition Report',
      body: 'SellKaro generates a structured report separating Seller-Declared, Seller-Tested, AI Observation, and Unverified Hardware Boundaries.',
    },
    {
      icon: QrCode,
      title: '4. SHA-256 Anchoring & Public QR Verification',
      body: 'The canonical SHA-256 report hash is registered in ProductRegistry. Buyers scan the QR code or enter the Report ID to confirm the report has not been tampered with.',
    },
    {
      icon: Truck,
      title: '5. Delivery OTP & Evidence-Backed Disputes',
      body: 'Orders record dispatch milestones in TransactionRegistry and require a Buyer Delivery OTP on handover. Buyers receive a 48-hour window to open disputes in DisputeRegistry.',
    },
  ];

  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div>
          <Badge tone="brand">End-to-End Flow</Badge>
          <h1 className="mt-3 font-display text-3xl font-extrabold">How SellKaro Works</h1>
          <p className="mt-2 text-sm text-[var(--sk-text-secondary)]">
            From device listing to delivery OTP and dispute arbitration.
          </p>
        </div>

        <div className="space-y-4">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.title}
                className="flex items-start gap-4 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-brand-soft)] text-[var(--sk-text-brand)]">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold">{s.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--sk-text-secondary)]">
                    {s.body}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/seller/new">
            <Button>Try 9-Step Seller Wizard</Button>
          </Link>
          <Link to="/verify/SK-R-9042">
            <Button variant="secondary">Open QR Hash Verifier</Button>
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}

export function TrustPage() {
  const [chain, setChain] = useState<any>(null);

  useEffect(() => {
    void trustService.getBlockchainStatus().then(setChain);
  }, []);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div>
          <Badge tone="trust">Trust &amp; Blockchain Architecture</Badge>
          <h1 className="mt-3 font-display text-3xl font-extrabold">
            Four On-Chain Registries. Zero Off-Chain Secrets.
          </h1>
          <p className="mt-2 text-sm text-[var(--sk-text-secondary)]">
            Live status of SellKaro smart contracts deployed on Hardhat and off-chain safeguards.
          </p>
        </div>

        <TrustNoticeBanner kind="hash" />

        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <ShieldCheck className="h-5 w-5 text-[var(--sk-trust)]" />
              Blockchain Network Status
            </h2>
            <Badge tone={chain?.connected ? 'trust' : 'warn'}>
              {chain?.connected
                ? `Connected · Block #${chain.blockNumber}`
                : 'Offline / Local Fallback'}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
            Network: {chain?.network || 'Hardhat Localhost'} · Chain ID: {chain?.chainId || 31337}
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              ['IdentityRegistry', chain?.contracts?.IdentityRegistry, 'Non-PII KYC credential statuses & revocations'],
              ['ProductRegistry', chain?.contracts?.ProductRegistry, 'SHA-256 condition report hashes & versioning'],
              ['TransactionRegistry', chain?.contracts?.TransactionRegistry, 'Order milestones & delivery OTP commitments'],
              ['DisputeRegistry', chain?.contracts?.DisputeRegistry, 'Dispute evidence hashes & human resolution notes'],
            ].map(([name, addr, desc]) => (
              <div
                key={name as string}
                className="rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-4 text-xs"
              >
                <p className="font-display text-sm font-bold text-[var(--sk-text-primary)]">{name}</p>
                <p className="mt-1 font-mono text-[11px] text-[var(--sk-text-brand)] break-all">
                  {(addr as string) || 'Deploy via `npx hardhat run scripts/deploy-local.js --network localhost`'}
                </p>
                <p className="mt-1 text-[var(--sk-text-secondary)]">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/verify/SK-R-9042">
            <Button>
              <QrCode className="h-4 w-4" /> Verify Sample Report (SK-R-9042)
            </Button>
          </Link>
          <Link to="/reports/SK-R-9042">
            <Button variant="secondary">
              <Gavel className="h-4 w-4" /> View Full Condition Report
            </Button>
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}

export function FaqPage() {
  const items = [
    {
      q: 'What makes SellKaro different from regular classifieds?',
      a: 'Every device carries a structured Condition Report distinguishing seller claims, seller tests, OpenCV/AI screening, and unverified hardware limits—plus a SHA-256 hash anchored in ProductRegistry.',
    },
    {
      q: 'Can AI QuickCheck detect dead pixels or hidden motherboard damage?',
      a: 'No. AI QuickCheck evaluates uploaded photo quality, glare, duplicates, and visible OCR text. Hidden motherboard damage, true battery chemical degradation, and water indicators are explicitly listed as unverified.',
    },
    {
      q: 'What are the demo account credentials for testing?',
      a: 'Buyer: buyer@sellkaro.demo / Password123! · Seller: seller@sellkaro.demo / Password123! · Admin Reviewer: admin@sellkaro.demo / Password123! · Demo OTP: 4829 or 123456.',
    },
    {
      q: 'How does Delivery OTP protect buyers and sellers?',
      a: 'Funds/completion remain pending until the buyer enters the delivery OTP upon physical receipt, which anchors a handover commitment in TransactionRegistry.',
    },
  ];

  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div>
          <Badge tone="neutral">FAQ</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold">Frequently Asked Questions</h1>
        </div>
        <div className="space-y-4">
          {items.map((it) => (
            <div
              key={it.q}
              className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card"
            >
              <h2 className="flex items-center gap-2 font-display text-base font-bold">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--sk-trust)]" />
                {it.q}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[var(--sk-text-secondary)]">{it.a}</p>
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}

export function SellerGuidelinesPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <Badge tone="brand">Seller Guidelines</Badge>
        <h1 className="font-display text-3xl font-extrabold">Evidence &amp; Disclosure Standards</h1>
        <p className="text-sm text-[var(--sk-text-secondary)]">
          SellKaro rewards transparent disclosures. Sellers must photograph natural hardware state,
          note visible blemishes upfront, and never claim lab diagnostics that were not performed.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            ['Clear Natural Lighting', 'Avoid heavy flash glare or filters; OpenCV checks blur, brightness, glare, and duplicates.'],
            ['Honest Known Defects', 'List scuffs, replaced components, or battery cycles directly in Step 4 of the wizard.'],
            ['Serial / Spec Consistency', 'Ensure storage, model name, and variant match any visible About/Settings screenshots.'],
            ['Delivery Handover Window', 'Dispatch promptly and expect buyers to verify physical receipt via Delivery OTP before completion.'],
          ].map(([title, body]) => (
            <div key={title} className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
              <h2 className="font-display text-base font-bold">{title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--sk-text-secondary)]">{body}</p>
            </div>
          ))}
        </div>
        <Link to="/seller/new" className="inline-block">
          <Button>Launch 9-Step Seller Wizard</Button>
        </Link>
      </div>
    </PublicLayout>
  );
}

export function PrivacyPolicyPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-5">
        <Badge tone="trust">Off-Chain Privacy Design</Badge>
        <h1 className="font-display text-3xl font-extrabold">Privacy Policy</h1>
        <p className="text-sm leading-relaxed text-[var(--sk-text-secondary)]">
          SellKaro follows strict data minimization between off-chain storage and public smart
          contracts. Names, email addresses, mobile numbers, street addresses, map pins, KYC ID
          previews, and product photographs remain off-chain. Only non-PII credential commitments,
          SHA-256 condition report hashes, and milestone/dispute identifiers are anchored on-chain.
        </p>
        <TrustNoticeBanner kind="demo" />
      </div>
    </PublicLayout>
  );
}

export function TermsPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-5">
        <Badge tone="neutral">Platform Terms</Badge>
        <h1 className="font-display text-3xl font-extrabold">Terms &amp; Conditions</h1>
        <p className="text-sm leading-relaxed text-[var(--sk-text-secondary)]">
          This application operates as a hackathon prototype demonstrating verified second-hand
          electronics and milestone-backed services. Condition Reports distinguish seller claims from
          AI photo screening and explicitly note unverified internal hardware limits. Smart contracts
          verify record integrity only; human reviewers govern disputes and KYC revocations.
        </p>
      </div>
    </PublicLayout>
  );
}

export function ContactPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-5">
        <Badge tone="brand">Contact &amp; Support</Badge>
        <h1 className="font-display text-3xl font-extrabold">Contact SellKaro Team</h1>
        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card space-y-3 text-sm">
          <p className="text-[var(--sk-text-secondary)]">
            For order handovers or post-delivery evidence disputes, please submit a structured case
            directly through the Dispute Resolution Center so a human reviewer can inspect baseline
            report hashes against your evidence.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/disputes">
              <Button>Open Dispute Center</Button>
            </Link>
            <Link to="/verify/SK-R-9042">
              <Button variant="secondary">Public QR Hash Verifier</Button>
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

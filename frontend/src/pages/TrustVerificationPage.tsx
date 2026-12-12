import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Gavel,
  KeyRound,
  Lock,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Truck,
  UserCheck,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { DEMO_REPORTS } from '../mocks/reports';
import { trustService } from '../services/trustService';

const ARCHITECTURE_NODES = [
  'User',
  'Identity Verification',
  'Product Evidence',
  'AI Screening',
  'Condition Report',
  'SHA-256 Hash',
  'Blockchain Anchor',
  'Verification',
];

const TRUST_COMPONENTS = [
  {
    icon: UserCheck,
    title: '1. Identity Verification',
    summary:
      'Buyers, Sellers, and Freelancers submit OTP & KYC details stored strictly off-chain. Only non-PII commitment hashes enter smart contracts.',
  },
  {
    icon: ShieldCheck,
    title: '2. Seller Credentials',
    summary:
      'IdentityRegistry tracks Unverified, Pending, Active, and Revoked credential states separately from product condition claims.',
  },
  {
    icon: KeyRound,
    title: '3. Buyer Verification',
    summary:
      'Verified buyers use OTP-confirmed accounts and PIN-checked addresses for delivery handover accountability.',
  },
  {
    icon: Cpu,
    title: '4. AI-Assisted Product Screening',
    summary:
      'Vision AI / deterministic fallback cross-checks visible details and escalates contradictions cleanly to Human Review.',
  },
  {
    icon: Camera,
    title: '5. OpenCV Image Analysis',
    summary:
      'Python OpenCV evaluates Laplacian sharpness, brightness, glare ratio, resolution thresholds, and dHash duplicates.',
  },
  {
    icon: FileCheck2,
    title: '6. Structured Condition Reports',
    summary:
      'Four distinct sections separate Seller-Declared, Seller-Tested, AI Observations, and Unverified Hardware Limits.',
  },
  {
    icon: Lock,
    title: '7. SHA-256 Evidence Hashing',
    summary:
      'A canonical JSON digest creates a deterministic fingerprint so silent post-listing edits fail verification immediately.',
  },
  {
    icon: ShieldAlert,
    title: '8. Blockchain Anchoring',
    summary:
      'ProductRegistry stores the report ID, SHA-256 hash, version, and status—never storing raw images or personal info on-chain.',
  },
  {
    icon: QrCode,
    title: '9. QR-Based Verification',
    summary:
      'Buyers scan any listing QR or visit /verify/:id to recompute hashes live against the deployed contract.',
  },
  {
    icon: Truck,
    title: '10. Delivery OTP Handover',
    summary:
      'TransactionRegistry logs dispatch milestones and marks completion when the buyer confirms physical receipt OTP.',
  },
  {
    icon: Gavel,
    title: '11. Human Dispute Handling',
    summary:
      'Within the 48-hour inspection window, buyers submit unboxing evidence to human moderators recorded in DisputeRegistry.',
  },
];

export function TrustVerificationPage() {
  const [chain, setChain] = useState<any>(null);
  const [sampleLayer, setSampleLayer] = useState<'declared' | 'tested' | 'ai' | 'unverified'>('declared');
  const sampleReport = DEMO_REPORTS[0];

  useEffect(() => {
    void trustService.getBlockchainStatus().then(setChain);
  }, []);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="border-b border-[var(--sk-border-subtle)] pb-6">
          <Badge tone="trust">Trust &amp; Verification Infrastructure</Badge>
          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            How Evidence, AI Screening &amp; Blockchain Work Together
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--sk-text-secondary)]">
            SellKaro replaces vague marketplace claims with layered evidence and cryptographic hash
            integrity. Only verified hashes and statuses touch the blockchain; personal records
            remain private off-chain.
          </p>
        </div>

        {/* Visual Architecture Flow Diagram */}
        <section className="rounded-[var(--sk-radius-xl)] bg-[var(--sk-bg-dark)] p-6 text-white shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--sk-bg-secondary)]">
              END-TO-END ARCHITECTURE DIAGRAM
            </span>
            <Badge tone={chain?.connected && chain?.contractsDeployed !== false ? 'trust' : 'warn'}>
              {chain?.connected
                ? chain?.contractsDeployed === false
                  ? `Hardhat Connected (Block #${chain.blockNumber} · Deploy Contracts)`
                  : `Live Hardhat Node · Block #${chain.blockNumber}`
                : 'Blockchain RPC Offline / Demo Inspect Mode'}
            </Badge>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            {ARCHITECTURE_NODES.map((node, idx) => (
              <div key={node} className="flex items-center gap-2">
                <div className="rounded-[var(--sk-radius-md)] border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-semibold">
                  <span className="mr-1.5 font-mono text-[10px] text-[var(--sk-bg-secondary)]">
                    0{idx + 1}
                  </span>
                  {node}
                </div>
                {idx < ARCHITECTURE_NODES.length - 1 && (
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--sk-bg-secondary)]" />
                )}
              </div>
            ))}
          </div>

          <p className="mt-4 text-xs text-white/75">
            Key boundary: A blockchain hash match verifies data integrity since registration—not
            that physical device claims are truthful. AI screening never replaces human moderation.
          </p>
        </section>

        {/* All 11 Trust Components */}
        <section>
          <h2 className="font-display text-2xl font-bold text-[var(--sk-text-primary)]">
            Eleven Core Trust &amp; Verification Safeguards
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {TRUST_COMPONENTS.map((comp) => {
              const Icon = comp.icon;
              return (
                <div
                  key={comp.title}
                  className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-brand-soft)] text-[var(--sk-text-brand)]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-3 font-display text-sm font-bold text-[var(--sk-text-primary)]">
                    {comp.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--sk-text-secondary)]">
                    {comp.summary}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Interactive Sample Evidence Report (Clearly Labelled Demo Data) */}
        <section className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--sk-border-subtle)] pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="warn">DEMONSTRATION DATA · SAMPLE EVIDENCE REPORT</Badge>
                <span className="font-mono text-xs text-[var(--sk-text-muted)]">
                  {sampleReport.reportId}
                </span>
              </div>
              <h2 className="mt-2 font-display text-xl font-bold">{sampleReport.listingTitle}</h2>
            </div>
            <div className="flex gap-2">
              <Link to={`/reports/${sampleReport.reportId}`}>
                <Button size="sm" variant="secondary">
                  Open Full Report Page
                </Button>
              </Link>
              <Link to={`/verify/${sampleReport.reportId}`}>
                <Button size="sm">
                  <QrCode className="h-3.5 w-3.5" /> Test QR Verification
                </Button>
              </Link>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {(
              [
                ['declared', '1. Seller-Declared'],
                ['tested', '2. Seller-Tested Checklist'],
                ['ai', '3. AI & OpenCV Screening'],
                ['unverified', '4. Unverified Limits'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setSampleLayer(k)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  sampleLayer === k
                    ? 'bg-[var(--sk-bg-brand)] text-white'
                    : 'border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] text-[var(--sk-text-secondary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-4 rounded-[var(--sk-radius-lg)] bg-[var(--sk-bg-canvas)] p-5 text-xs">
            {sampleLayer === 'declared' && (
              <div className="space-y-2">
                <p className="font-semibold text-[var(--sk-text-primary)]">
                  Declared Grade: {sampleReport.sellerDeclared.condition}
                </p>
                <p className="text-[var(--sk-text-secondary)]">{sampleReport.sellerDeclared.summary}</p>
                <p className="font-semibold">Disclosed Defects: {sampleReport.sellerDeclared.knownDefects.join(', ')}</p>
              </div>
            )}
            {sampleLayer === 'tested' && (
              <div className="space-y-2">
                {sampleReport.sellerTested.checklist.map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded bg-[var(--sk-bg-surface)] px-3 py-2">
                    <span>{item.label}</span>
                    <Badge tone={item.status === 'Pass' ? 'trust' : 'warn'}>{item.status}</Badge>
                  </div>
                ))}
              </div>
            )}
            {sampleLayer === 'ai' && (
              <div className="space-y-2">
                <p className="text-[var(--sk-text-muted)]">{sampleReport.aiObservation.disclaimer}</p>
                {sampleReport.aiObservation.findings.map((f) => (
                  <div key={f.id} className="rounded bg-[var(--sk-bg-surface)] p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{f.area}</span>
                      <Badge tone={f.mismatchFlagged ? 'warn' : 'trust'}>{f.confidenceLabel}</Badge>
                    </div>
                    <p className="mt-1 text-[var(--sk-text-secondary)]">{f.observation}</p>
                  </div>
                ))}
              </div>
            )}
            {sampleLayer === 'unverified' && (
              <ul className="space-y-1.5 text-[var(--sk-text-secondary)]">
                {sampleReport.unverifiedItems.map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sk-warn)]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Live Deployed Registry Addresses */}
        <section className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <CheckCircle2 className="h-5 w-5 text-[var(--sk-trust)]" />
              Active Smart Contract Registry Manifest
            </h2>
            <span className="font-mono text-xs text-[var(--sk-text-muted)]">
              {chain?.network || 'Hardhat Localhost'} · Chain ID {chain?.chainId || 31337}
            </span>
          </div>
          {chain?.reason && <p className="mt-1 text-xs text-[var(--sk-warn)]">{chain.reason}</p>}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              ['IdentityRegistry', chain?.contracts?.IdentityRegistry],
              ['ProductRegistry', chain?.contracts?.ProductRegistry],
              ['TransactionRegistry', chain?.contracts?.TransactionRegistry],
              ['DisputeRegistry', chain?.contracts?.DisputeRegistry],
            ].map(([name, addr]) => (
              <div key={name as string} className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3 text-xs">
                <p className="font-display font-bold">{name}</p>
                <p className="mt-1 font-mono text-[11px] break-all text-[var(--sk-text-brand)]">
                  {(addr as string) || 'Start Hardhat node and run deploy-local.js to view active address'}
                </p>
              </div>
            ))}
          </div>
        </section>

        <TrustNoticeBanner kind="hash" />
      </div>
    </PublicLayout>
  );
}

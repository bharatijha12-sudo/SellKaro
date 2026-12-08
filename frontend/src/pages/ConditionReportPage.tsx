import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, HelpCircle, QrCode } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ErrorState } from '../components/feedback/ErrorState';
import { BlockchainProofCard } from '../features/trust/BlockchainProofCard';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { formatDateTime } from '../lib/formatters';
import { trustService } from '../services/trustService';
import { ConditionReport } from '../types/report';

export function ConditionReportPage() {
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<ConditionReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const found = id ? await trustService.getReportById(id) : undefined;
      if (active) {
        setReport(found ?? null);
        setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  if (!loading && !report) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-3xl px-4 py-16">
          <ErrorState
            title="Condition Report unavailable"
            description="No report matches this ID, or the listing has not yet generated a QuickCheck report."
          />
        </div>
      </PublicLayout>
    );
  }

  if (!report) return null;

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--sk-border-subtle)] pb-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-[var(--sk-text-muted)]">
                {report.reportId} · {report.version}
              </span>
              <Badge tone={report.status === 'Active' ? 'trust' : 'warn'}>{report.status}</Badge>
              <Badge tone="neutral">DEMO REPORT</Badge>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold">{report.listingTitle}</h1>
            <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
              Issued by {report.issuer} on {formatDateTime(report.createdAt)} · Seller Credential:{' '}
              <span className="font-mono">{report.sellerCredentialId}</span>
            </p>
          </div>

          <div className="flex gap-2">
            <Link to={`/verify/${report.reportId}`}>
              <Button size="sm">
                <QrCode className="h-3.5 w-3.5" /> Public QR Verify
              </Button>
            </Link>
            <Link to={`/products/${report.listingId}`}>
              <Button size="sm" variant="secondary">
                Back to Listing
              </Button>
            </Link>
          </div>
        </div>

        <div className="mt-6">
          <TrustNoticeBanner kind="trust" />
        </div>

        {/* 4 Distinct Evidence Layers */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* 1. Seller Declared */}
          <section className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
            <Badge tone="neutral">Source: Seller-Declared</Badge>
            <h2 className="mt-3 font-display text-base font-semibold">
              Declared Condition: {report.sellerDeclared.condition}
            </h2>
            <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
              {report.sellerDeclared.summary}
            </p>
            <h3 className="mt-4 text-xs font-semibold text-[var(--sk-text-primary)]">
              Known Defects Disclosed
            </h3>
            <ul className="mt-1.5 list-disc pl-4 text-xs text-[var(--sk-text-secondary)]">
              {report.sellerDeclared.knownDefects.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
            <h3 className="mt-4 text-xs font-semibold text-[var(--sk-text-primary)]">Accessories</h3>
            <ul className="mt-1.5 list-disc pl-4 text-xs text-[var(--sk-text-secondary)]">
              {report.sellerDeclared.accessories.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </section>

          {/* 2. Seller Tested */}
          <section className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
            <Badge tone="brand">Source: Seller-Tested Checklist</Badge>
            <p className="mt-2 text-xs text-[var(--sk-text-muted)]">
              {report.sellerTested.disclaimer}
            </p>
            <div className="mt-3 space-y-2">
              {report.sellerTested.checklist.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-[var(--sk-radius-sm)] bg-[var(--sk-bg-canvas)] px-3 py-2 text-xs"
                >
                  <span>{item.label}</span>
                  <span
                    className={`font-semibold ${
                      item.status === 'Pass'
                        ? 'text-[var(--sk-trust)]'
                        : item.status === 'Issue Noted'
                        ? 'text-[var(--sk-warn)]'
                        : 'text-[var(--sk-text-muted)]'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* 3. AI-Assisted Observation */}
          <section className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
            <Badge tone="brand">Source: AI-Assisted Observation</Badge>
            <p className="mt-2 text-xs text-[var(--sk-text-muted)]">
              {report.aiObservation.disclaimer}
            </p>
            <div className="mt-3 space-y-2.5">
              {report.aiObservation.findings.map((f) => (
                <div
                  key={f.id}
                  className="rounded-[var(--sk-radius-md)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{f.area}</span>
                    <Badge tone={f.mismatchFlagged ? 'warn' : 'trust'}>{f.confidenceLabel}</Badge>
                  </div>
                  <p className="mt-1 text-[var(--sk-text-secondary)]">{f.observation}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 4. Professional Inspection & Unverified Limits */}
          <section className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
            <Badge tone={report.professionalInspection.performed ? 'trust' : 'warn'}>
              {report.professionalInspection.performed
                ? 'Source: Professional Inspection'
                : 'Professional Inspection: Not Performed'}
            </Badge>
            <p className="mt-2 text-xs text-[var(--sk-text-secondary)]">
              {report.professionalInspection.inspectorNote}
            </p>

            <h3 className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-[var(--sk-text-primary)]">
              <HelpCircle className="h-3.5 w-3.5 text-[var(--sk-warn)]" />
              Explicitly Unverified / Not Checked
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-[var(--sk-text-secondary)]">
              {report.unverifiedItems.map((u) => (
                <li key={u} className="flex items-start gap-1.5">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sk-text-muted)]" />
                  <span>{u}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="mt-6">
          <BlockchainProofCard
            registry={report.blockchainProof.registry}
            reportHash={report.blockchainProof.reportHash}
            txReference={report.blockchainProof.txReference}
            anchoredAt={report.blockchainProof.anchoredAt}
            reportId={report.reportId}
            limitationNote={report.blockchainProof.limitationNote}
          />
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-[var(--sk-text-muted)]">
          <CheckCircle2 className="h-4 w-4 text-[var(--sk-trust)]" />
          <span>Raw photos and personal details remain off-chain; only hashes/IDs are anchored.</span>
        </div>
      </div>
    </PublicLayout>
  );
}

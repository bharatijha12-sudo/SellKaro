import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Cpu, FileCheck2 } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { DEMO_REPORTS } from '../mocks/reports';
import { trustService } from '../services/trustService';
import { ConditionReport } from '../types/report';

export function QuickCheckPage() {
  const { id } = useParams<{ id: string }>();
  const [reports, setReports] = useState<ConditionReport[]>(DEMO_REPORTS);
  const [report, setReport] = useState<ConditionReport>(DEMO_REPORTS[0]);

  useEffect(() => {
    void trustService.getAllReports().then((all) => {
      if (all.length > 0) setReports(all);
    });
    if (id) {
      void trustService.getReportById(id).then((found) => {
        if (found) setReport(found);
      });
    }
  }, [id]);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--sk-border-subtle)] pb-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">AI-Assisted QuickCheck</Badge>
              <Badge tone={report.status === 'Active' ? 'trust' : 'warn'}>{report.status}</Badge>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold">{report.listingTitle}</h1>
            <p className="mt-1 font-mono text-xs text-[var(--sk-text-muted)]">
              Listing: {report.listingId} · Report: {report.reportId}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {reports.slice(0, 4).map((r) => (
              <Button
                key={r.reportId}
                size="sm"
                variant={report.reportId === r.reportId ? 'primary' : 'secondary'}
                onClick={() => setReport(r)}
              >
                {r.reportId} ({r.status})
              </Button>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <TrustNoticeBanner kind="ai" />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
              <h2 className="font-display text-base font-semibold">Submitted Evidence Frames</h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {report.evidencePhotos.map((ev) => (
                  <div
                    key={ev.id}
                    className="overflow-hidden rounded-[var(--sk-radius-md)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)]"
                  >
                    <img src={ev.url} alt={ev.label} className="aspect-[4/3] w-full object-cover" />
                    <div className="p-2.5 text-xs">
                      <p className="font-semibold">{ev.label}</p>
                      <p className="text-[11px] text-[var(--sk-text-muted)]">{ev.capturedSource}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
              <h2 className="font-display text-base font-semibold">
                Seller-Tested Checklist Responses
              </h2>
              <p className="mt-1 text-xs text-[var(--sk-text-muted)]">
                {report.sellerTested.disclaimer}
              </p>
              <div className="mt-4 space-y-2.5">
                {report.sellerTested.checklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold">{item.label}</p>
                      <p className="text-[var(--sk-text-secondary)]">{item.notes}</p>
                    </div>
                    <Badge
                      tone={
                        item.status === 'Pass'
                          ? 'trust'
                          : item.status === 'Issue Noted'
                          ? 'warn'
                          : 'neutral'
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[var(--sk-text-brand)]" />
                <h2 className="font-display text-base font-semibold">AI-Assisted Observations</h2>
              </div>

              <dl className="mt-4 space-y-2 rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-subtle)] p-3 text-xs">
                {Object.entries(report.aiObservation.ocrExtracted).map(([k, val]) => (
                  <div key={k}>
                    <dt className="font-mono text-[11px] text-[var(--sk-text-muted)]">{k}</dt>
                    <dd className="font-medium text-[var(--sk-text-primary)]">{val}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-4 space-y-3">
                {report.aiObservation.findings.map((f) => (
                  <div
                    key={f.id}
                    className={`rounded-[var(--sk-radius-md)] border p-3 text-xs ${
                      f.mismatchFlagged
                        ? 'border-[var(--sk-warn)]/40 bg-[var(--sk-warn-soft)]'
                        : 'border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{f.area}</span>
                      <Badge tone={f.mismatchFlagged ? 'warn' : 'trust'}>
                        {f.confidenceLabel}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[var(--sk-text-secondary)]">{f.observation}</p>
                  </div>
                ))}
              </div>

              {report.aiObservation.requiresHumanReview ? (
                <div className="mt-4 flex items-start gap-2 rounded-[var(--sk-radius-md)] bg-[var(--sk-warn-soft)] p-3 text-xs text-[var(--sk-warn)]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Uncertain finding escalated to Admin Human Review Queue. AI never auto-rejects
                    or diagnoses hidden faults.
                  </span>
                </div>
              ) : (
                <div className="mt-4 flex items-start gap-2 rounded-[var(--sk-radius-md)] bg-[var(--sk-trust-soft)] p-3 text-xs text-[var(--sk-trust)]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>No visible claim mismatch detected in uploaded frames.</span>
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-2">
                <Link to={`/reports/${report.reportId}`}>
                  <Button size="sm">
                    <FileCheck2 className="h-3.5 w-3.5" /> View Full Condition Report
                  </Button>
                </Link>
                <Link to="/admin">
                  <Button size="sm" variant="secondary">
                    Open Reviewer Console
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

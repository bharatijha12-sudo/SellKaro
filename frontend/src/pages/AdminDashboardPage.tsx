import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Gavel, ShieldAlert, Ban } from 'lucide-react';
import { AdminLayout } from '../layouts/AdminLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAppContext } from '../app/providers';
import { formatDateTime } from '../lib/formatters';
import { orderService } from '../services/orderService';
import { trustService } from '../services/trustService';
import { AdminFlagItem, DisputeRecord } from '../types/order';

export function AdminDashboardPage() {
  const { pushToast } = useAppContext();
  const [flags, setFlags] = useState<AdminFlagItem[]>([]);
  const [disputes, setDisputes] = useState<DisputeRecord[]>([]);

  useEffect(() => {
    void trustService.getAdminFlags().then(setFlags);
    void orderService.getDisputes().then(setDisputes);
  }, []);

  const handleFlagAction = async (id: string, status: AdminFlagItem['status']) => {
    const updated = await trustService.updateAdminFlagStatus(id, status);
    setFlags(updated);
    pushToast({
      tone: status === 'Approved' ? 'trust' : 'warn',
      title: `Item ${id} marked as ${status} (Demo)`,
    });
  };

  const handleDisputeDecision = async (
    disputeId: string,
    status: DisputeRecord['status'],
    note: string
  ) => {
    const updated = await orderService.updateDisputeStatus(disputeId, status, note);
    setDisputes(updated);
    pushToast({ tone: 'trust', title: `Dispute ${disputeId} updated (Demo)` });
  };

  return (
    <AdminLayout>
      <div className="border-b border-[var(--sk-border-subtle)] pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="dark">HUMAN REVIEWER CONSOLE (DEMO)</Badge>
          <Badge tone="warn">AI Escalations &amp; Disputes</Badge>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold">
          Trust Governance &amp; Review Queue
        </h1>
        <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
          Inspect uncertain AI QuickCheck escalations, demo KYC credentials, flagged listings, and
          dispute arbitration cases.
        </p>
      </div>

      <div className="mt-6">
        <TrustNoticeBanner
          kind="ai"
          customText="Human reviewers make final governance decisions. Uncertain AI flags and buyer disputes are never auto-decided by AI or blockchain."
        />
      </div>

      {/* Flagged Listings, AI Queue & Credential Revocation */}
      <section className="mt-8 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <ShieldAlert className="h-5 w-5 text-[var(--sk-warn)]" />
          Uncertain AI Queue, Flagged Listings &amp; KYC Review
        </h2>

        <div className="mt-4 divide-y divide-[var(--sk-border-subtle)]">
          {flags.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-4 py-4 lg:flex-row lg:items-center"
            >
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-[var(--sk-text-muted)]">{item.id}</span>
                  <Badge tone="brand">{item.targetType}</Badge>
                  <Badge
                    tone={
                      item.status === 'Approved'
                        ? 'trust'
                        : item.status === 'Revoked'
                        ? 'danger'
                        : 'warn'
                    }
                  >
                    {item.status}
                  </Badge>
                </div>
                <p className="mt-1.5 font-display text-sm font-semibold">{item.title}</p>
                <p className="mt-0.5 text-xs text-[var(--sk-text-secondary)]">{item.reason}</p>
                <p className="mt-1 text-[11px] text-[var(--sk-text-muted)]">
                  Target: {item.targetId} · Submitted {formatDateTime(item.submittedAt)}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {item.targetType === 'AI QuickCheck' && (
                  <Link to={`/quickcheck/${item.targetId}`}>
                    <Button size="sm" variant="ghost">
                      Inspect Evidence
                    </Button>
                  </Link>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleFlagAction(item.id, 'Approved')}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--sk-trust)]" /> Approve
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => handleFlagAction(item.id, 'Revoked')}
                >
                  <Ban className="h-3.5 w-3.5" /> Revoke / Suspend
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Dispute Arbitration */}
      <section className="mt-8 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <Gavel className="h-5 w-5 text-[var(--sk-text-brand)]" />
          Dispute Arbitration ({disputes.length})
        </h2>

        <div className="mt-4 space-y-4">
          {disputes.map((d) => (
            <div
              key={d.disputeId}
              className="rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs text-[var(--sk-text-muted)]">
                  {d.disputeId} · Order {d.orderId}
                </span>
                <Badge tone={d.status.startsWith('Resolved') ? 'trust' : 'warn'}>{d.status}</Badge>
              </div>
              <p className="mt-1.5 text-sm font-semibold">{d.listingTitle}</p>
              <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">{d.explanation}</p>
              <p className="mt-2 text-xs text-[var(--sk-text-primary)]">{d.reviewerNote}</p>

              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    handleDisputeDecision(
                      d.disputeId,
                      'Resolved — Refund Recommended (Demo)',
                      'Human reviewer verified buyer unboxing evidence vs. report baseline (Demo).'
                    )
                  }
                >
                  Recommend Refund (Demo)
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    handleDisputeDecision(
                      d.disputeId,
                      'Resolved — Listing Upheld (Demo)',
                      'Human reviewer confirmed item matched disclosed defects (Demo).'
                    )
                  }
                >
                  Uphold Listing (Demo)
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </AdminLayout>
  );
}

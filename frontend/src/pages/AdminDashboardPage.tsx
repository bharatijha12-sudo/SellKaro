import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Flag,
  Gavel,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { AdminLayout } from '../layouts/AdminLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAppContext } from '../app/providers';
import { formatDateTime } from '../lib/formatters';
import { orderService } from '../services/orderService';
import { trustService } from '../services/trustService';
import { listingService } from '../services/listingService';
import { isLiveApiConfigured } from '../services/apiClient';
import { AdminFlagItem, DisputeRecord } from '../types/order';
import { ProductListing } from '../types/product';

type AdminTab = 'overview' | 'kyc' | 'reports' | 'moderation' | 'disputes' | 'blockchain';

export function AdminDashboardPage() {
  const { pushToast } = useAppContext();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [flags, setFlags] = useState<AdminFlagItem[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [listings, setListings] = useState<ProductListing[]>([]);
  const [disputes, setDisputes] = useState<DisputeRecord[]>([]);
  const [blockchain, setBlockchain] = useState<any>(null);

  const loadOverview = async () => {
    const [allListings, mappedDisputes] = await Promise.all([
      listingService.getAllListings(),
      orderService.getDisputes(),
    ]);
    setListings(allListings.filter((x): x is ProductListing => x.kind === 'product'));
    setDisputes(mappedDisputes);

    if (isLiveApiConfigured()) {
      try {
        const overview = await trustService.getAdminOverview();
        setFlags(overview.flags);
        setReports(overview.reports || []);
        setUsers(overview.users || []);
        setBlockchain(overview.blockchain);
        return;
      } catch {
        // fallback below
      }
    }

    const [f, rep, chain] = await Promise.all([
      trustService.getAdminFlags(),
      trustService.getAllReports(),
      trustService.getBlockchainStatus(),
    ]);
    setFlags(f);
    setReports(rep);
    setBlockchain(chain);
  };

  useEffect(() => {
    void loadOverview();
  }, []);

  const handleFlagAction = async (item: AdminFlagItem, action: 'APPROVE' | 'REVOKE') => {
    if (isLiveApiConfigured()) {
      try {
        if (item.targetType === 'AI QuickCheck') {
          await trustService.reviewReport(item.targetId, action);
        } else if (item.targetType.includes('KYC')) {
          await trustService.reviewKyc(item.targetId, action);
        }
        await loadOverview();
        pushToast({
          tone: action === 'APPROVE' ? 'trust' : 'warn',
          title: `${item.targetId} ${action === 'APPROVE' ? 'approved' : 'revoked'}`,
        });
        return;
      } catch (err: any) {
        pushToast({ tone: 'danger', title: 'Action failed', description: err?.message });
      }
    }

    const updated = await trustService.updateAdminFlagStatus(
      item.id,
      action === 'APPROVE' ? 'Approved' : 'Revoked'
    );
    setFlags(updated);
    pushToast({
      tone: action === 'APPROVE' ? 'trust' : 'warn',
      title: `Item ${item.id} marked as ${action === 'APPROVE' ? 'Approved' : 'Revoked'} (Demo)`,
    });
  };

  const handleKycUserAction = async (userIdOrCred: string, decision: 'APPROVE' | 'REVOKE') => {
    try {
      await trustService.reviewKyc(userIdOrCred, decision);
      await loadOverview();
      pushToast({
        tone: decision === 'APPROVE' ? 'trust' : 'warn',
        title: `Credential ${userIdOrCred} ${decision === 'APPROVE' ? 'activated' : 'revoked'}`,
      });
    } catch (err: any) {
      pushToast({ tone: 'danger', title: 'Action failed', description: err?.message });
    }
  };

  const handleReportAction = async (reportCode: string, decision: 'APPROVE' | 'REVOKE') => {
    try {
      await trustService.reviewReport(reportCode, decision);
      await loadOverview();
      pushToast({
        tone: decision === 'APPROVE' ? 'trust' : 'warn',
        title: `Report ${reportCode} ${decision === 'APPROVE' ? 'approved' : 'revoked'}`,
      });
    } catch (err: any) {
      pushToast({ tone: 'danger', title: 'Action failed', description: err?.message });
    }
  };

  const handleFlagListing = async (listingId: string, currentlyFlagged: boolean) => {
    try {
      if (isLiveApiConfigured()) {
        await trustService.moderateListingFlag(
          listingId,
          !currentlyFlagged,
          !currentlyFlagged ? 'Flagged by admin moderator' : undefined
        );
        await loadOverview();
      }
      pushToast({
        tone: 'warn',
        title: !currentlyFlagged ? 'Listing flagged for review' : 'Listing flag cleared',
      });
    } catch (err: any) {
      pushToast({ tone: 'danger', title: 'Moderation update failed', description: err?.message });
    }
  };

  const handleDisputeDecision = async (
    disputeId: string,
    status: DisputeRecord['status'],
    note: string
  ) => {
    const updated = await orderService.updateDisputeStatus(disputeId, status, note);
    setDisputes(updated);
    pushToast({ tone: 'trust', title: `Dispute ${disputeId} resolved by human reviewer` });
  };

  return (
    <AdminLayout>
      <div className="border-b border-[var(--sk-border-subtle)] pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="dark">HUMAN REVIEWER CONSOLE</Badge>
          <Badge tone="warn">AI Escalations, KYC &amp; Disputes</Badge>
          {blockchain && (
            <Badge tone={blockchain.connected ? 'trust' : 'neutral'}>
              {blockchain.connected
                ? `Hardhat Block #${blockchain.blockNumber}${blockchain.contractsDeployed === false ? ' (Undeployed)' : ''}`
                : 'Blockchain Offline Fallback'}
            </Badge>
          )}
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold">
          Trust Governance &amp; Review Queue
        </h1>
        <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
          Inspect pending KYC credentials, AI QuickCheck reports, flagged listings, blockchain
          contracts, and buyer/seller dispute arbitration cases.
        </p>
      </div>

      {/* Summary Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Review Queue Flags', val: flags.length, icon: ShieldAlert },
          { label: 'Condition Reports', val: reports.length, icon: FileCheck2 },
          { label: 'Registered Users', val: users.length || 4, icon: Users },
          { label: 'Open / Logged Disputes', val: disputes.length, icon: Gavel },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-4 shadow-card"
            >
              <div className="flex items-center justify-between text-xs text-[var(--sk-text-muted)]">
                <span>{card.label}</span>
                <Icon className="h-4 w-4 text-[var(--sk-text-brand)]" />
              </div>
              <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">{card.val}</p>
            </div>
          );
        })}
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            ['overview', `Overview & Queue (${flags.length})`],
            ['kyc', `Pending KYC & Users (${users.length || 4})`],
            ['reports', `Product Reports (${reports.length})`],
            ['moderation', `Listing Moderation (${listings.length})`],
            ['disputes', `Disputes (${disputes.length})`],
            ['blockchain', 'Blockchain Verification'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === id
                ? 'bg-[var(--sk-bg-brand)] text-white'
                : 'border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] text-[var(--sk-text-secondary)] hover:bg-[var(--sk-bg-subtle)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        <TrustNoticeBanner
          kind="ai"
          customText="Human reviewers make final governance decisions. Uncertain AI flags and buyer disputes are never auto-decided by AI or blockchain."
        />
      </div>

      {/* OVERVIEW + QUEUE */}
      {(tab === 'overview' || tab === 'disputes') && tab === 'overview' && (
        <section className="mt-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
            <ShieldAlert className="h-5 w-5 text-[var(--sk-warn)]" />
            AI Review Queue, Flagged Listings &amp; KYC Credentials ({flags.length})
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
                    onClick={() => void handleFlagAction(item, 'APPROVE')}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--sk-trust)]" /> Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => void handleFlagAction(item, 'REVOKE')}
                  >
                    <Ban className="h-3.5 w-3.5" /> Revoke
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* KYC & USER MANAGEMENT */}
      {tab === 'kyc' && (
        <section className="mt-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
          <h2 className="font-display text-lg font-bold">
            User Management &amp; Seller Credentials
          </h2>
          <div className="mt-4 divide-y divide-[var(--sk-border-subtle)]">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold">{u.name}</span>
                    <Badge tone="neutral">{u.accountTrack || u.role}</Badge>
                    <Badge
                      tone={
                        u.credentialStatus === 'ACTIVE'
                          ? 'trust'
                          : u.credentialStatus === 'REVOKED'
                          ? 'danger'
                          : 'warn'
                      }
                    >
                      {u.credentialStatus || 'PENDING'}
                    </Badge>
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-[var(--sk-text-muted)]">
                    {u.email} · {u.credentialId || 'No Cred ID'} · KYC: {u.kycStatus}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleKycUserAction(u.id, 'APPROVE')}
                  >
                    Approve KYC
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => void handleKycUserAction(u.id, 'REVOKE')}
                  >
                    Revoke Credential
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* PRODUCT REPORTS */}
      {tab === 'reports' && (
        <section className="mt-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
          <h2 className="font-display text-lg font-bold">Product Condition Reports &amp; Evidence</h2>
          <div className="mt-4 divide-y divide-[var(--sk-border-subtle)]">
            {reports.map((r) => {
              const code = r.reportCode || r.reportId;
              return (
                <div
                  key={code}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold">{code}</span>
                      <Badge tone={r.status === 'ACTIVE' || r.status === 'Active' ? 'trust' : 'warn'}>
                        {r.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm font-semibold">
                      {r.listing?.title || r.listingTitle || r.listingId}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--sk-text-muted)]">
                      Seller Cred: {r.sellerCredentialId}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link to={`/reports/${code}`}>
                      <Button size="sm" variant="ghost">
                        Inspect Report
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void handleReportAction(code, 'APPROVE')}
                    >
                      Approve Active
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => void handleReportAction(code, 'REVOKE')}
                    >
                      Revoke
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* LISTING MODERATION */}
      {tab === 'moderation' && (
        <section className="mt-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
          <h2 className="font-display text-lg font-bold">Marketplace Listing Moderation</h2>
          <div className="mt-4 divide-y divide-[var(--sk-border-subtle)]">
            {listings.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={item.images[0]}
                    alt={item.title}
                    className="h-12 w-14 rounded object-cover"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone="neutral">{item.category}</Badge>
                      {item.flagged && <Badge tone="danger">Flagged</Badge>}
                    </div>
                    <p className="mt-0.5 text-sm font-semibold">{item.title}</p>
                    <p className="text-xs text-[var(--sk-text-muted)]">Seller: {item.sellerName}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Link to={`/products/${item.id}`}>
                    <Button size="sm" variant="ghost">
                      View
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant={item.flagged ? 'secondary' : 'danger'}
                    onClick={() => void handleFlagListing(item.id, Boolean(item.flagged))}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    {item.flagged ? 'Clear Flag' : 'Flag Listing'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* DISPUTE ARBITRATION */}
      {(tab === 'overview' || tab === 'disputes') && (
        <section className="mt-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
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
                  <Badge
                    tone={
                      d.status.startsWith('Resolved') || d.status.startsWith('RESOLVED')
                        ? 'trust'
                        : 'warn'
                    }
                  >
                    {d.status}
                  </Badge>
                </div>
                <p className="mt-1.5 text-sm font-semibold">{d.listingTitle}</p>
                <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">{d.explanation}</p>
                <p className="mt-2 text-xs text-[var(--sk-text-primary)]">{d.reviewerNote}</p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      void handleDisputeDecision(
                        d.disputeId,
                        'Resolved — Refund Recommended (Demo)',
                        'Human reviewer verified buyer unboxing evidence vs. report baseline.'
                      )
                    }
                  >
                    Recommend Refund
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      void handleDisputeDecision(
                        d.disputeId,
                        'Resolved — Listing Upheld (Demo)',
                        'Human reviewer confirmed item matched disclosed defects.'
                      )
                    }
                  >
                    Uphold Listing
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* BLOCKCHAIN VERIFICATION */}
      {tab === 'blockchain' && (
        <section className="mt-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <Cpu className="h-5 w-5 text-[var(--sk-trust)]" />
              Hardhat Smart Contract Verification
            </h2>
            <Badge tone={blockchain?.connected ? 'trust' : 'warn'}>
              {blockchain?.connected ? `Block #${blockchain.blockNumber}` : 'Offline'}
            </Badge>
          </div>
          {blockchain?.reason && (
            <p className="text-xs text-[var(--sk-warn)]">{blockchain.reason}</p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {Object.entries(blockchain?.contracts || {}).map(([name, addr]) => (
              <div
                key={name}
                className="rounded-[var(--sk-radius-md)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-3 text-xs"
              >
                <p className="font-display font-bold">{name}</p>
                <p className="mt-1 font-mono text-[11px] break-all text-[var(--sk-text-brand)]">
                  {(addr as string) || 'Not deployed'}
                </p>
              </div>
            ))}
          </div>
          <Link to="/verify/SK-R-9042" className="inline-block">
            <Button size="sm">
              <ShieldCheck className="h-3.5 w-3.5" /> Open Public QR &amp; Hash Verifier
            </Button>
          </Link>
        </section>
      )}
    </AdminLayout>
  );
}

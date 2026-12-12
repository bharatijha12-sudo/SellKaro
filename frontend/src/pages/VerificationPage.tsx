import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Copy, ShieldAlert, Search, ExternalLink } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { PublicLayout } from '../layouts/PublicLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAppContext } from '../app/providers';
import { formatDateTime } from '../lib/formatters';
import { trustService } from '../services/trustService';
import { VerificationResult } from '../types/report';

export function VerificationPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { pushToast } = useAppContext();

  const [lookupId, setLookupId] = useState(id ?? 'SK-R-9042');
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [loading, setLoading] = useState(false);

  const runVerify = async (ref: string) => {
    setLoading(true);
    try {
      const res = await trustService.verifyReportReference(ref);
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const target = id ?? 'SK-R-9042';
    setLookupId(target);
    void runVerify(target);
  }, [id]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupId.trim()) return;
    navigate(`/verify/${encodeURIComponent(lookupId.trim())}`);
  };

  const shareUrl = `${window.location.origin}/verify/${result?.reportId ?? lookupId}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      pushToast({ tone: 'trust', title: 'Verification link copied' });
    } catch {
      pushToast({ tone: 'neutral', title: 'Link ready', description: shareUrl });
    }
  };

  const verifiedOk = Boolean(result && result.hashMatches && result.status === 'Active');

  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="border-b border-[var(--sk-border-subtle)] pb-6">
          <Badge tone="brand">Public QR &amp; ProductRegistry Verifier</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
            Verify Condition Report &amp; Blockchain Integrity
          </h1>
          <p className="mt-1 text-sm text-[var(--sk-text-secondary)]">
            Recompute the canonical SHA-256 hash of a Condition Report and verify it against the
            deployed ProductRegistry smart contract.
          </p>

          <form onSubmit={handleSearch} className="mt-5 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sk-text-muted)]" />
              <input
                type="text"
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
                placeholder="Enter Report ID (e.g. SK-R-9042, SK-R-9049, SK-R-9055)"
                className="h-10 w-full rounded-[var(--sk-radius-md)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] pl-9 pr-3 font-mono text-xs"
              />
            </div>
            <Button type="submit" loading={loading}>
              Verify Hash
            </Button>
          </form>

          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="text-[var(--sk-text-muted)]">Presets:</span>
            {['SK-R-9042', 'SK-R-9049', 'SK-R-9055', 'SK-R-REVOKED'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => navigate(`/verify/${preset}`)}
                className="rounded-full border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] px-2.5 py-0.5 font-mono text-[11px] hover:bg-[var(--sk-bg-subtle)]"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {result && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {verifiedOk ? (
                    <CheckCircle2 className="h-5 w-5 text-[var(--sk-trust)]" />
                  ) : (
                    <ShieldAlert
                      className={`h-5 w-5 ${
                        result.status === 'Human Review' || result.localHashMatches
                          ? 'text-[var(--sk-warn)]'
                          : 'text-[var(--sk-danger)]'
                      }`}
                    />
                  )}
                  <h2 className="font-display text-lg font-bold">
                    {result.onChainVerified
                      ? 'On-Chain Hash Match Confirmed'
                      : result.localHashMatches
                      ? 'Off-Chain SHA-256 Match (Hardhat Node Offline)'
                      : result.hashMatches
                      ? 'Hash Match Confirmed (Demo)'
                      : 'Verification Warning / Not Found'}
                  </h2>
                </div>
                <Badge
                  tone={
                    result.status === 'Active'
                      ? 'trust'
                      : result.status === 'Human Review'
                      ? 'warn'
                      : 'danger'
                  }
                >
                  {result.status}
                </Badge>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[var(--sk-text-secondary)]">
                {result.explanation}
              </p>

              <dl className="mt-5 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3">
                  <dt className="text-[var(--sk-text-muted)]">Report ID &amp; Version</dt>
                  <dd className="mt-0.5 font-mono font-semibold">
                    {result.reportId} ({result.version})
                  </dd>
                </div>
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3">
                  <dt className="text-[var(--sk-text-muted)]">Product ID</dt>
                  <dd className="mt-0.5 font-mono font-semibold">{result.listingId}</dd>
                </div>
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3">
                  <dt className="text-[var(--sk-text-muted)]">Seller Credential Status</dt>
                  <dd className="mt-0.5 font-semibold">
                    {result.sellerCredentialId} · {result.sellerCredentialStatus}
                  </dd>
                </div>
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3">
                  <dt className="text-[var(--sk-text-muted)]">Network &amp; Registration Time</dt>
                  <dd className="mt-0.5 font-medium">
                    {result.network || 'Hardhat Localhost'} ·{' '}
                    {result.anchoredAt ? formatDateTime(result.anchoredAt) : '—'}
                  </dd>
                </div>
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3 sm:col-span-2">
                  <dt className="text-[var(--sk-text-muted)]">ProductRegistry Contract Address</dt>
                  <dd className="mt-0.5 font-mono break-all">
                    {result.contractAddress || 'Not connected to active Hardhat node'}
                  </dd>
                </div>
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3 sm:col-span-2">
                  <dt className="text-[var(--sk-text-muted)]">Blockchain Transaction Hash</dt>
                  <dd className="mt-0.5 font-mono break-all">
                    {result.txHash || 'Seeded / Off-chain record'}
                  </dd>
                </div>
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3 sm:col-span-2">
                  <dt className="text-[var(--sk-text-muted)]">Registered Report SHA-256 Hash</dt>
                  <dd className="mt-0.5 font-mono break-all">{result.registeredHash}</dd>
                </div>
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3 sm:col-span-2">
                  <dt className="text-[var(--sk-text-muted)]">Recomputed Off-Chain SHA-256 Hash</dt>
                  <dd
                    className={`mt-0.5 font-mono break-all ${
                      result.hashMatches || result.localHashMatches
                        ? 'text-[var(--sk-trust)]'
                        : 'text-[var(--sk-danger)]'
                    }`}
                  >
                    {result.computedHash}
                  </dd>
                </div>
              </dl>

              {result.listingId !== 'N/A' && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link to={`/reports/${result.reportId}`}>
                    <Button size="sm" variant="secondary">
                      Open Condition Report <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              )}
            </div>

            <div className="flex flex-col items-center justify-center rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 text-center shadow-card lg:col-span-4">
              <div className="rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-white p-4">
                <QRCodeSVG value={shareUrl} size={156} level="M" />
              </div>
              <p className="mt-3 font-mono text-xs font-semibold">{result.reportId}</p>
              <p className="mt-1 text-[11px] text-[var(--sk-text-muted)]">
                Scan to verify report integrity against ProductRegistry
              </p>
              <Button variant="secondary" size="sm" className="mt-4" onClick={copyLink}>
                <Copy className="h-3.5 w-3.5" /> Copy Public Link
              </Button>
            </div>
          </div>
        )}

        <div className="mt-6">
          <TrustNoticeBanner kind="hash" />
        </div>
      </div>
    </PublicLayout>
  );
}

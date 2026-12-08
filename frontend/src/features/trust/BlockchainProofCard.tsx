import { ShieldCheck, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDateTime, formatShortHash } from '../../lib/formatters';
import { Badge } from '../../components/ui/Badge';

export function BlockchainProofCard({
  registry,
  reportHash,
  txReference,
  anchoredAt,
  reportId,
  limitationNote,
}: {
  registry: string;
  reportHash: string;
  txReference: string;
  anchoredAt: string;
  reportId?: string;
  limitationNote: string;
}) {
  return (
    <div className="rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-4 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[var(--sk-trust)]" />
          <span className="font-display text-sm font-semibold text-[var(--sk-text-primary)]">
            {registry} Integrity Record
          </span>
        </div>
        <Badge tone="trust">Hash Anchored (Demo)</Badge>
      </div>

      <dl className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
        <div className="rounded-[var(--sk-radius-sm)] bg-[var(--sk-bg-subtle)] p-2.5">
          <dt className="text-[11px] text-[var(--sk-text-muted)]">Registered SHA-256 Hash</dt>
          <dd className="mt-0.5 font-mono text-[11px] font-medium text-[var(--sk-text-primary)] break-all">
            {formatShortHash(reportHash, 14, 10)}
          </dd>
        </div>
        <div className="rounded-[var(--sk-radius-sm)] bg-[var(--sk-bg-subtle)] p-2.5">
          <dt className="text-[11px] text-[var(--sk-text-muted)]">Testnet Reference &amp; Time</dt>
          <dd className="mt-0.5 font-mono text-[11px] text-[var(--sk-text-primary)]">
            {txReference} · {formatDateTime(anchoredAt)}
          </dd>
        </div>
      </dl>

      <p className="mt-2.5 text-[11px] leading-relaxed text-[var(--sk-text-secondary)]">
        {limitationNote}
      </p>

      {reportId && (
        <div className="mt-3">
          <Link
            to={`/verify/${reportId}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sk-text-brand)] hover:underline"
          >
            Open QR &amp; Public Hash Verifier <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}

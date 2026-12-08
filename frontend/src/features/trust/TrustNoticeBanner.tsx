import { ShieldCheck, Info } from 'lucide-react';
import { TRUST_NOTICES } from '../../config/constants';

export function TrustNoticeBanner({
  kind = 'demo',
  customText,
}: {
  kind?: 'demo' | 'trust' | 'ai' | 'hash';
  customText?: string;
}) {
  const text =
    customText ??
    (kind === 'demo'
      ? TRUST_NOTICES.demoSimulation
      : kind === 'ai'
      ? TRUST_NOTICES.aiLimitation
      : kind === 'hash'
      ? TRUST_NOTICES.hashLimitation
      : TRUST_NOTICES.noDefectGuarantee);

  return (
    <div className="flex items-start gap-2.5 rounded-[var(--sk-radius-md)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-subtle)] px-3.5 py-2.5 text-xs text-[var(--sk-text-secondary)]">
      {kind === 'trust' || kind === 'hash' ? (
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sk-trust)]" />
      ) : (
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sk-text-brand)]" />
      )}
      <p className="leading-relaxed">{text}</p>
    </div>
  );
}

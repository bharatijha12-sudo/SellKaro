import React from 'react';

export type BadgeTone = 'trust' | 'brand' | 'warn' | 'danger' | 'neutral' | 'dark';

const TONE_CLASSES: Record<BadgeTone, string> = {
  trust: 'bg-[var(--sk-trust-soft)] text-[var(--sk-trust)] border border-[var(--sk-trust)]/20',
  brand: 'bg-[var(--sk-bg-brand-soft)] text-[var(--sk-text-brand)] border border-[var(--sk-bg-brand)]/15',
  warn: 'bg-[var(--sk-warn-soft)] text-[var(--sk-warn)] border border-[var(--sk-warn)]/25',
  danger: 'bg-[var(--sk-danger-soft)] text-[var(--sk-danger)] border border-[var(--sk-danger)]/20',
  neutral: 'bg-[var(--sk-bg-subtle)] text-[var(--sk-text-secondary)] border border-[var(--sk-border-subtle)]',
  dark: 'bg-[var(--sk-bg-dark)] text-[var(--sk-text-inverse)] border border-transparent',
};

export function Badge({
  tone = 'neutral',
  className = '',
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

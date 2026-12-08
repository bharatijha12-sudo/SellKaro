import React from 'react';
import { PackageSearch } from 'lucide-react';

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--sk-radius-xl)] border border-dashed border-[var(--sk-border-strong)] bg-[var(--sk-bg-surface)] px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--sk-bg-subtle)] text-[var(--sk-text-secondary)]">
        <PackageSearch className="h-5 w-5" />
      </div>
      <h3 className="font-display text-base font-semibold text-[var(--sk-text-primary)]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[var(--sk-text-secondary)]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

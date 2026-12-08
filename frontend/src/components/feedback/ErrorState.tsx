import { AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button';

export function ErrorState({
  title = 'Unable to load data',
  description = 'The requested service or record could not be loaded right now.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-[var(--sk-radius-xl)] border border-[var(--sk-danger)]/30 bg-[var(--sk-danger-soft)] px-6 py-10 text-center"
    >
      <AlertCircle className="mb-2 h-6 w-6 text-[var(--sk-danger)]" />
      <h3 className="font-display text-base font-semibold text-[var(--sk-text-primary)]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[var(--sk-text-secondary)]">{description}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  );
}

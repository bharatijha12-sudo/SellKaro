import { CheckCircle2, AlertTriangle, X, Info } from 'lucide-react';
import { useAppContext } from '../../app/providers';

export function ToastContainer() {
  const { toasts, dismissToast } = useAppContext();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const icon =
          toast.tone === 'trust' ? (
            <CheckCircle2 className="h-4 w-4 text-[var(--sk-trust)] shrink-0" />
          ) : toast.tone === 'warn' || toast.tone === 'danger' ? (
            <AlertTriangle
              className={`h-4 w-4 shrink-0 ${
                toast.tone === 'danger' ? 'text-[var(--sk-danger)]' : 'text-[var(--sk-warn)]'
              }`}
            />
          ) : (
            <Info className="h-4 w-4 text-[var(--sk-text-brand)] shrink-0" />
          );

        return (
          <div
            key={toast.id}
            className="flex items-start gap-3 rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-3.5 shadow-card-hover animate-sk-enter"
          >
            <div className="mt-0.5">{icon}</div>
            <div className="flex-1 text-xs">
              <p className="font-semibold text-[var(--sk-text-primary)]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-[var(--sk-text-secondary)]">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-1 text-[var(--sk-text-muted)] hover:bg-[var(--sk-bg-subtle)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

import { Link } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--sk-text-muted)]">
          404 · Route Not Found
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold">Page not found</h1>
        <p className="mt-2 text-sm text-[var(--sk-text-secondary)]">
          The marketplace page or report reference you requested does not exist.
        </p>
        <Link to="/" className="mt-6 inline-block">
          <Button>Return to Marketplace Home</Button>
        </Link>
      </div>
    </PublicLayout>
  );
}

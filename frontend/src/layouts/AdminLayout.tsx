import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { AccountNav } from '../components/navigation/AccountNav';
import { Footer } from '../components/navigation/Footer';
import { Header } from '../components/navigation/Header';
import { Button } from '../components/ui/Button';

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, signInDemo } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <div className="flex min-h-screen flex-col bg-[var(--sk-bg-canvas)]">
      <Header />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {!isAdmin ? (
          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-warn)]/30 bg-[var(--sk-bg-surface)] p-8 text-center shadow-card">
            <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-[var(--sk-warn)]" />
            <h1 className="font-display text-xl font-bold">Reviewer Role Required (UI Gate)</h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--sk-text-secondary)]">
              Admin queues are role-gated based on backend role (frontend hiding is not security).
              Switch to the Demo Admin Reviewer role to inspect the queue.
            </p>
            <Button className="mt-4" onClick={() => signInDemo('admin')}>
              Switch to Demo Admin Reviewer
            </Button>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <AccountNav role="admin" />
            </div>
            {children}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Lock } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { AccountNav } from '../components/navigation/AccountNav';
import { Footer } from '../components/navigation/Footer';
import { Header } from '../components/navigation/Header';
import { Button } from '../components/ui/Button';

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, authLoading } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <div className="flex min-h-screen flex-col bg-[var(--sk-bg-canvas)]">
      <Header />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {authLoading ? (
          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-8 text-center shadow-card">
            <p className="text-sm text-[var(--sk-text-secondary)]">Verifying reviewer authorization...</p>
          </div>
        ) : !isAdmin ? (
          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-warn)]/30 bg-[var(--sk-bg-surface)] p-8 text-center shadow-card">
            <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-[var(--sk-warn)]" />
            <h1 className="font-display text-xl font-bold text-[var(--sk-text-primary)]">
              Authorized Reviewer Access Only
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--sk-text-secondary)]">
              Admin queues, KYC decisions, credential revocation, and dispute arbitration are enforced by backend role-based access control.
              Public registration cannot grant reviewer access.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link to="/login">
                <Button className="gap-2">
                  <Lock className="h-4 w-4" /> Sign In with Reviewer Account
                </Button>
              </Link>
              <Link to="/">
                <Button variant="secondary">Return Home</Button>
              </Link>
            </div>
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

import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { AccountNav } from '../components/navigation/AccountNav';
import { Footer } from '../components/navigation/Footer';
import { Header } from '../components/navigation/Header';
import { Button } from '../components/ui/Button';

export function FreelancerLayout({ children }: { children: React.ReactNode }) {
  const { user, authLoading } = useAuth();
  return (
    <div className="flex min-h-screen flex-col bg-[var(--sk-bg-canvas)]">
      <Header />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {authLoading ? (
          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-8 text-center shadow-card">
            <p className="text-sm text-[var(--sk-text-secondary)]">Checking freelancer session...</p>
          </div>
        ) : !user ? (
          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-8 text-center shadow-card">
            <h1 className="font-display text-xl font-bold text-[var(--sk-text-primary)]">
              Freelancer Workspace Requires Sign In
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--sk-text-secondary)]">
              Sign in or register as a Freelancer to publish digital services, manage portfolio items, and deliver milestone orders.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link to="/login">
                <Button>Sign In</Button>
              </Link>
              <Link to="/register">
                <Button variant="secondary">Register as Freelancer</Button>
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <AccountNav role="freelancer" />
            </div>
            {children}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

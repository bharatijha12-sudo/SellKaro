import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { AccountNav } from '../components/navigation/AccountNav';
import { Footer } from '../components/navigation/Footer';
import { Header } from '../components/navigation/Header';
import { Button } from '../components/ui/Button';

export function BuyerLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen flex-col bg-[var(--sk-bg-canvas)]">
      <Header />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {!user ? (
          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-8 text-center shadow-card">
            <h1 className="font-display text-xl font-bold">Sign in required</h1>
            <p className="mt-2 text-sm text-[var(--sk-text-secondary)]">
              Access your demo buyer orders, saved addresses, and wishlist after signing in.
            </p>
            <Link to="/login" className="mt-4 inline-block">
              <Button>Go to Sign In (Demo)</Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <AccountNav role="buyer" />
            </div>
            {children}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

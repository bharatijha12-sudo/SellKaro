import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { AccountNav } from '../components/navigation/AccountNav';
import { Footer } from '../components/navigation/Footer';
import { Header } from '../components/navigation/Header';
import { Button } from '../components/ui/Button';

export function SellerLayout({ children }: { children: React.ReactNode }) {
  const { user, signInDemo } = useAuth();
  return (
    <div className="flex min-h-screen flex-col bg-[var(--sk-bg-canvas)]">
      <Header />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {!user ? (
          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-8 text-center shadow-card">
            <h1 className="font-display text-xl font-bold">Seller &amp; Freelancer Workspace</h1>
            <p className="mt-2 text-sm text-[var(--sk-text-secondary)]">
              Sign in as a demo seller/freelancer to manage products, online services, and QuickCheck evidence.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Button onClick={() => signInDemo('seller')}>Continue as Seller (Demo)</Button>
              <Link to="/login">
                <Button variant="secondary">Sign In Page</Button>
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <AccountNav role="seller" />
            </div>
            {children}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

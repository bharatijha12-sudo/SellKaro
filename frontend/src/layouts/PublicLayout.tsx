import React from 'react';
import { Footer } from '../components/navigation/Footer';
import { Header } from '../components/navigation/Header';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--sk-bg-canvas)]">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

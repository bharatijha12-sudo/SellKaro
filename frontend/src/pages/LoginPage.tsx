import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAuth } from '../hooks/useAuth';
import { UserRole } from '../types/auth';

export function LoginPage() {
  const { signInDemo } = useAuth();
  const navigate = useNavigate();
  const [contact, setContact] = useState('aarav.m@demo.sellkaro');
  const [otp, setOtp] = useState('123456');
  const [role, setRole] = useState<UserRole>('buyer');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contact.trim() || otp.trim().length < 4) {
      setError('Enter a contact email/mobile and 4+ digit demo OTP.');
      return;
    }
    setError('');
    setLoading(true);
    await signInDemo(role);
    setLoading(false);
    navigate(role === 'admin' ? '/admin' : role === 'seller' ? '/seller' : '/buyer');
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card sm:p-8">
          <div className="flex items-center justify-between">
            <Badge tone="neutral">DEMO / SANDBOX AUTH</Badge>
            <ShieldCheck className="h-5 w-5 text-[var(--sk-trust)]" />
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold">Sign in to SellKaro</h1>
          <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
            Simulated OTP authentication for frontend walkthroughs. No passwords are stored in
            browser storage.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              label="Email or Mobile (Demo)"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
            />
            <Input
              label="One-Time Passcode (Demo: 123456)"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              error={error}
            />

            <div>
              <span className="mb-1.5 block text-xs font-medium text-[var(--sk-text-primary)]">
                Select Demo Role
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['buyer', 'seller', 'admin'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-[var(--sk-radius-md)] border px-2 py-2 text-xs font-semibold capitalize ${
                      role === r
                        ? 'border-[var(--sk-bg-brand)] bg-[var(--sk-bg-brand-soft)] text-[var(--sk-text-brand)]'
                        : 'border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] text-[var(--sk-text-secondary)]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <Button type="submit" fullWidth size="lg" loading={loading}>
              Sign In with Demo OTP
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-[var(--sk-text-secondary)]">
            New to SellKaro?{' '}
            <Link to="/register" className="font-semibold text-[var(--sk-text-brand)] hover:underline">
              Create Demo Account
            </Link>
          </p>
        </div>

        <div className="mt-4">
          <TrustNoticeBanner kind="demo" />
        </div>
      </div>
    </PublicLayout>
  );
}

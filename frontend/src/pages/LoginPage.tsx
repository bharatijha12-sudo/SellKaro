import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, Eye, EyeOff, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { DEMO_ACCOUNTS } from '../config/constants';
import { useAuth } from '../hooks/useAuth';
import { UserRole } from '../types/auth';

const REMEMBER_EMAIL_KEY = 'sellkaro_remember_email';

export function LoginPage() {
  const { signInWithCredentials, signInDemo } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_EMAIL_KEY);
      if (saved) setEmail(saved);
    } catch {
      // ignore
    }
  }, []);

  const redirectForRole = (role: UserRole) => {
    if (role === 'admin') return '/admin';
    if (role === 'freelancer') return '/freelancer';
    if (role === 'seller') return '/seller';
    return '/buyer';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      if (rememberMe) {
        try {
          localStorage.setItem(REMEMBER_EMAIL_KEY, cleaned);
        } catch {
          // ignore
        }
      } else {
        try {
          localStorage.removeItem(REMEMBER_EMAIL_KEY);
        } catch {
          // ignore
        }
      }

      const session = await signInWithCredentials(cleaned, password);
      navigate(redirectForRole(session.user.role));
    } catch (err: any) {
      setError(err?.message || 'Sign in failed. Verify your email and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoFillAndLogin = async (demoEmail: string, demoPassword: string, role: UserRole) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
    setLoading(true);
    try {
      const session = await signInWithCredentials(demoEmail, demoPassword);
      navigate(redirectForRole(session.user.role));
    } catch {
      await signInDemo(role);
      navigate(redirectForRole(role));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Editorial Security Panel */}
          <div className="flex flex-col justify-between rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-sage)]/55 p-6 sm:p-8 lg:col-span-5">
            <div>
              <Badge tone="trust">
                <ShieldCheck className="h-3 w-3" /> Verified Identity &amp; Access
              </Badge>
              <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[var(--sk-text-primary)]">
                Sign in to SellKaro
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[var(--sk-text-secondary)]">
                Manage second-hand electronics listings, inspect AI screening reports, verify SHA-256
                hashes, or deliver freelance service milestones from your role workspace.
              </p>

              <div className="mt-6 space-y-3 rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-4 text-xs">
                <div className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sk-text-brand)]" />
                  <p className="text-[var(--sk-text-secondary)]">
                    Sessions authenticate via JWT tokens issued by <code className="font-mono">/api/auth/login</code> and honor role-based permissions.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sk-trust)]" />
                  <p className="text-[var(--sk-text-secondary)]">
                    New to SellKaro? Choose <strong className="text-[var(--sk-text-primary)]">Buyer</strong>,{' '}
                    <strong className="text-[var(--sk-text-primary)]">Seller</strong>, or{' '}
                    <strong className="text-[var(--sk-text-primary)]">Freelancer</strong> onboarding on registration.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-4 text-xs text-[var(--sk-text-muted)]">
              Never expose private reviewer credentials in public flows. Administrator privileges are
              verified exclusively against backend roles.
            </div>
          </div>

          {/* Right Sign In Form */}
          <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card sm:p-8 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-[var(--sk-text-primary)]">
              Welcome back
            </h2>
            <p className="mt-1 text-xs text-[var(--sk-text-muted)]">
              Enter your registered email and password to open your dashboard.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--sk-text-primary)]">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    autoComplete="current-password"
                    required
                    className="w-full rounded-[var(--sk-radius-md)] border border-[var(--sk-border-default)] bg-[var(--sk-bg-canvas)] px-3.5 py-2.5 pr-10 text-sm text-[var(--sk-text-primary)] placeholder:text-[var(--sk-text-muted)] focus:border-[var(--sk-bg-brand)] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--sk-text-muted)] hover:text-[var(--sk-text-primary)]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--sk-text-secondary)]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded accent-[var(--sk-bg-brand)]"
                  />
                  Remember email on this device
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setResetSent(false);
                    setForgotOpen(true);
                  }}
                  className="font-semibold text-[var(--sk-text-brand)] hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-[var(--sk-radius-md)] border border-[var(--sk-danger)]/30 bg-[var(--sk-danger-soft)] px-3 py-2 text-xs text-[var(--sk-danger)]"
                >
                  {error}
                </div>
              )}

              <Button type="submit" fullWidth size="lg" loading={loading}>
                Sign In
              </Button>
            </form>

            {/* Optional Collapsible Demo Testing Drawer */}
            <details className="mt-6 rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-3.5 text-xs">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-[var(--sk-text-secondary)]">
                <span>Local Hackathon Sandbox Accounts (For Evaluation Only)</span>
                <ChevronDown className="h-4 w-4" />
              </summary>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.role}
                    type="button"
                    disabled={loading}
                    onClick={() => void handleDemoFillAndLogin(acc.email, acc.password, acc.role)}
                    className="rounded-[var(--sk-radius-md)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] px-3 py-2 text-left transition-colors hover:border-[var(--sk-bg-brand)]"
                  >
                    <p className="font-bold capitalize text-[var(--sk-text-primary)]">{acc.role}</p>
                    <p className="truncate font-mono text-[10px] text-[var(--sk-text-muted)]">{acc.email}</p>
                  </button>
                ))}
              </div>
            </details>

            <p className="mt-5 text-center text-xs text-[var(--sk-text-secondary)]">
              New to SellKaro?{' '}
              <Link to="/register" className="font-semibold text-[var(--sk-text-brand)] hover:underline">
                Create a Buyer, Seller, or Freelancer Account →
              </Link>
            </p>
          </div>
        </div>
      </div>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Password Recovery Notice"
      >
        <div className="space-y-4 text-xs">
          <p className="leading-relaxed text-[var(--sk-text-secondary)]">
            Password reset links require an SMTP email provider which is not configured on this local backend.
            You can create a new account via registration or sign in with your existing password.
          </p>
          <Input
            label="Registered Email"
            type="email"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            placeholder="you@example.com"
          />
          {resetSent ? (
            <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-warn-soft)] p-3 text-[var(--sk-warn)]">
              Recovery unavailable: no live email reset endpoint exists on the backend. Register a new account if locked out.
            </div>
          ) : (
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setForgotOpen(false)}>
                Close
              </Button>
              <Button size="sm" onClick={() => setResetSent(true)}>
                Check Reset Availability
              </Button>
            </div>
          )}
        </div>
      </Modal>
    </PublicLayout>
  );
}

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAuth } from '../hooks/useAuth';
import { UserRole } from '../types/auth';
import { isValidEmail, isValidIndianMobile } from '../lib/validators';

export function RegisterPage() {
  const { registerDemo } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [role, setRole] = useState<UserRole>('buyer');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Enter your full name.';
    if (!isValidEmail(email)) next.email = 'Enter a valid email address.';
    if (!isValidIndianMobile(mobile)) next.mobile = 'Enter a valid 10-digit mobile number.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    if (!otpSent) {
      setOtpSent(true);
      return;
    }
    if (otpCode.trim() !== '4829') {
      setErrors({ otp: 'Enter demo OTP 4829 to verify.' });
      return;
    }
    await registerDemo({ name, city, role, otpVerifiedDemo: true });
    navigate(role === 'seller' ? '/seller' : '/buyer');
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-lg px-4 py-12">
        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card sm:p-8">
          <Badge tone="neutral">DEMO ONBOARDING &amp; MOCK KYC</Badge>
          <h1 className="mt-3 font-display text-2xl font-bold">Create SellKaro Account</h1>
          <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
            Register as a Buyer or Seller/Freelancer. Simulated OTP &amp; credential issuance do not
            write PII to any public blockchain.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
              placeholder="e.g. Rohan Deshmukh"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                placeholder="name@example.com"
              />
              <Input
                label="Mobile Number"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                error={errors.mobile}
                placeholder="9876543210"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} />
              <Select
                label="Account Role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                options={[
                  { label: 'Buyer (Products & Services)', value: 'buyer' },
                  { label: 'Seller & Freelancer', value: 'seller' },
                ]}
              />
            </div>

            {otpSent && (
              <Input
                label="Enter Demo OTP (Use: 4829)"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                error={errors.otp}
                helper="Simulated OTP verification — no SMS sent."
              />
            )}

            <Button type="submit" fullWidth size="lg">
              {otpSent ? 'Complete Demo Registration' : 'Send Demo OTP'}
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-[var(--sk-text-secondary)]">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[var(--sk-text-brand)] hover:underline">
              Sign In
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

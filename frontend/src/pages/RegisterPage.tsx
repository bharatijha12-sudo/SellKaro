import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Eye,
  EyeOff,
  FileCheck2,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Store,
  UploadCloud,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { Button } from '../components/ui/Button';
import { Input, Select, TextArea } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { OtpInput } from '../components/ui/OtpInput';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { SERVICE_CATEGORIES } from '../config/constants';
import { useAuth } from '../hooks/useAuth';
import { useAppContext } from '../app/providers';
import { authService } from '../services/authService';
import { listingService } from '../services/listingService';
import { UserRole } from '../types/auth';
import { isValidEmail, isValidIndianMobile } from '../lib/validators';

type PublicRole = Exclude<UserRole, 'admin'>;

const ROLE_CARDS: Array<{
  role: PublicRole;
  title: string;
  subtitle: string;
  perks: string[];
  icon: typeof ShoppingBag;
}> = [
  {
    role: 'buyer',
    title: 'Buyer Account',
    subtitle: 'Shop quality-checked electronics & verified freelance services.',
    perks: [
      'Inspect condition reports & SHA-256 hashes before checkout',
      'OTP-confirmed delivery handover & buyer dispute filing',
      'Wishlist, saved delivery PINs & order timeline tracking',
    ],
    icon: ShoppingBag,
  },
  {
    role: 'seller',
    title: 'Seller Account',
    subtitle: 'Sell smartphones, laptops & tech gadgets with AI screening.',
    perks: [
      '10-step guided listing wizard with photo & video uploads',
      'OpenCV quality + AI QuickCheck evidence reports',
      'KYC submission & blockchain-anchored seller credential',
    ],
    icon: Store,
  },
  {
    role: 'freelancer',
    title: 'Freelancer Account',
    subtitle: 'Offer web design, development, UI/UX & digital services.',
    perks: [
      'Publish digital service packages with portfolio samples',
      'Receive milestone-backed orders & submit deliverables',
      'Identity verification status displayed alongside services',
    ],
    icon: Briefcase,
  },
];

export function RegisterPage() {
  const { registerAccount } = useAuth();
  const { pushToast } = useAppContext();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [role, setRole] = useState<PublicRole>('buyer');

  // Shared credentials
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Seller-specific onboarding
  const [sellerStoreBio, setSellerStoreBio] = useState('');
  const [docType, setDocType] = useState('PAN');
  const [docRefLast4, setDocRefLast4] = useState('');
  const [docPreviewUrl, setDocPreviewUrl] = useState('');
  const [docUploading, setDocUploading] = useState(false);

  // Freelancer-specific onboarding
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['Web development']);
  const [experienceYears, setExperienceYears] = useState('2+ years');
  const [portfolioUrl, setPortfolioUrl] = useState('');

  // OTP state
  const [otpCode, setOtpCode] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);
  const [otpSuccess, setOtpSuccess] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const t = setTimeout(() => setResendSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendSeconds]);

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((item) => item !== skill) : [...prev, skill]
    );
  };

  const handleKycPreviewUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocUploading(true);
    try {
      const uploaded = await listingService.uploadEvidenceFiles([file]);
      setDocPreviewUrl(uploaded[0]?.previewUrl || uploaded[0]?.url || URL.createObjectURL(file));
      pushToast({ tone: 'neutral', title: 'Document preview staged (off-chain only)' });
    } catch {
      setDocPreviewUrl(URL.createObjectURL(file));
    } finally {
      setDocUploading(false);
    }
  };

  const validateStep2 = () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Enter your full name (at least 2 characters).';
    if (!isValidEmail(email)) next.email = 'Enter a valid email address.';
    if (!isValidIndianMobile(mobile)) next.mobile = 'Enter a valid 10-digit Indian mobile number.';
    if (city.trim().length < 2) next.city = 'Enter your city or location.';
    if (password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';
    if (role === 'freelancer' && selectedSkills.length === 0) {
      next.skills = 'Select at least one freelance skill.';
    }
    if (!acceptedTerms) next.terms = 'Accept the Terms & Conditions and Privacy Policy to continue.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleProceedToOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep2()) return;
    setLoading(true);
    try {
      const res = await authService.sendOtp(mobile.trim() || email.trim(), 'mobile');
      setStep(3);
      setResendSeconds(30);
      setOtpCode('');
      setErrors({});
      pushToast({ tone: 'neutral', title: res.message });
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendSeconds > 0) return;
    const res = await authService.sendOtp(mobile.trim(), 'mobile');
    setResendSeconds(30);
    pushToast({ tone: 'neutral', title: res.message });
  };

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = otpCode.trim();
    if (cleaned !== '123456' && cleaned !== '4829') {
      setErrors({ otp: 'Enter sandbox OTP 123456 or 4829 to verify mobile.' });
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      const roleBio =
        role === 'freelancer'
          ? `Skills: ${selectedSkills.join(', ')} | Experience: ${experienceYears}${
              portfolioUrl.trim() ? ` | Portfolio: ${portfolioUrl.trim()}` : ''
            }`
          : role === 'seller'
          ? sellerStoreBio.trim() || `Verified electronics seller based in ${city.trim()}.`
          : `Buyer exploring curated devices & digital services in ${city.trim()}.`;

      setOtpSuccess('Demo OTP verified. Registering account...');
      await registerAccount({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: mobile.trim(),
        city: city.trim(),
        role,
        otpVerifiedDemo: true,
        bio: roleBio,
        specialties: role === 'freelancer' ? selectedSkills : undefined,
      });

      if ((role === 'seller' || role === 'freelancer') && docRefLast4.trim().length === 4) {
        try {
          await authService.submitKyc({
            docType,
            docRefLast4: docRefLast4.trim(),
            city: city.trim(),
          });
        } catch {
          // User can complete KYC later inside Profile if submission fails
        }
      }

      pushToast({
        tone: 'trust',
        title: `Welcome to SellKaro, ${name.trim()}!`,
        description: `Account created with role: ${role}.`,
      });

      navigate(role === 'freelancer' ? '/freelancer' : role === 'seller' ? '/seller' : '/buyer');
    } catch (err: any) {
      setOtpSuccess('');
      setErrors({ submit: err?.message || 'Registration failed. Try a different email.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Progress Indicator */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--sk-border-subtle)] pb-5">
          <div>
            <Badge tone="brand">Step {step} of 3</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[var(--sk-text-primary)]">
              {step === 1
                ? 'Choose Your Marketplace Role'
                : step === 2
                ? `${role === 'freelancer' ? 'Freelancer' : role === 'seller' ? 'Seller' : 'Buyer'} Account Setup`
                : 'Verify Mobile OTP'}
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold">
            {[
              { num: 1, label: 'Role' },
              { num: 2, label: 'Details' },
              { num: 3, label: 'OTP Verify' },
            ].map((item) => (
              <div
                key={item.num}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 ${
                  step === item.num
                    ? 'bg-[var(--sk-bg-brand)] text-white'
                    : step > item.num
                    ? 'bg-[var(--sk-trust-soft)] text-[var(--sk-trust)]'
                    : 'bg-[var(--sk-bg-subtle)] text-[var(--sk-text-muted)]'
                }`}
              >
                <span>{step > item.num ? '✓' : item.num}</span>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* STEP 1: Role Selection (Buyer, Seller, Freelancer only — NEVER Admin) */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {ROLE_CARDS.map((card) => {
                const Icon = card.icon;
                const active = role === card.role;
                return (
                  <button
                    key={card.role}
                    type="button"
                    onClick={() => setRole(card.role)}
                    className={`flex h-full flex-col justify-between rounded-[var(--sk-radius-xl)] border p-6 text-left transition-all ${
                      active
                        ? 'border-[var(--sk-bg-brand)] bg-[var(--sk-bg-brand-soft)] shadow-card'
                        : 'border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] hover:border-[var(--sk-border-strong)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--sk-bg-surface)] text-[var(--sk-text-brand)] shadow-sm">
                          <Icon className="h-5 w-5" />
                        </div>
                        {active && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sk-bg-brand)] px-2.5 py-0.5 text-[10px] font-bold text-white">
                            <CheckCircle2 className="h-3 w-3" /> Selected
                          </span>
                        )}
                      </div>
                      <h2 className="mt-4 font-display text-lg font-bold text-[var(--sk-text-primary)]">
                        {card.title}
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--sk-text-secondary)]">
                        {card.subtitle}
                      </p>
                      <ul className="mt-4 space-y-2 border-t border-[var(--sk-border-subtle)] pt-3 text-[11px] text-[var(--sk-text-secondary)]">
                        {card.perks.map((perk) => (
                          <li key={perk} className="flex items-start gap-1.5">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sk-trust)]" />
                            <span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-[var(--sk-text-muted)]">
                Already registered?{' '}
                <Link to="/login" className="font-semibold text-[var(--sk-text-brand)] hover:underline">
                  Sign In instead →
                </Link>
              </p>
              <Button size="lg" onClick={() => setStep(2)}>
                Continue as {role === 'freelancer' ? 'Freelancer' : role === 'seller' ? 'Seller' : 'Buyer'}{' '}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 2: Role-specific Account & Onboarding Details */}
        {step === 2 && (
          <form
            onSubmit={handleProceedToOtp}
            className="space-y-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card sm:p-8"
          >
            <div className="flex items-center justify-between">
              <Badge tone="brand">Role: {role.toUpperCase()}</Badge>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sk-text-secondary)] hover:text-[var(--sk-text-brand)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Change Role
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Full Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Priya Nair"
                error={errors.name}
              />
              <Input
                label="Email Address *"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya@example.com"
                error={errors.email}
              />
              <Input
                label="10-Digit Mobile Number *"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="9876543210"
                error={errors.mobile}
              />
              <Input
                label="City / Location *"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Bengaluru"
                error={errors.city}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--sk-text-primary)]">
                  Password (min 8 chars) *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-[var(--sk-radius-md)] border border-[var(--sk-border-default)] bg-[var(--sk-bg-canvas)] px-3.5 py-2.5 pr-10 text-sm text-[var(--sk-text-primary)]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--sk-text-muted)]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs text-[var(--sk-danger)]">{errors.password}</p>}
              </div>

              <Input
                label="Confirm Password *"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                error={errors.confirmPassword}
              />
            </div>

            {/* Seller-Specific Onboarding Fields */}
            {role === 'seller' && (
              <div className="space-y-4 rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[var(--sk-text-primary)]">
                    Seller Details &amp; Optional Demo KYC Preview
                  </h3>
                  <Badge tone="neutral">Off-Chain Only</Badge>
                </div>
                <TextArea
                  label="Seller Bio & Device Focus"
                  rows={2}
                  value={sellerStoreBio}
                  onChange={(e) => setSellerStoreBio(e.target.value)}
                  placeholder="Describe your store or electronics focus (Apple, laptops, audio)..."
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Select
                    label="ID Document Type"
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    options={[
                      { label: 'PAN Card (Demo)', value: 'PAN' },
                      { label: 'Aadhaar (Demo)', value: 'AADHAAR' },
                      { label: 'Passport (Demo)', value: 'PASSPORT' },
                    ]}
                  />
                  <Input
                    label="Last 4 Digits (Optional)"
                    value={docRefLast4}
                    maxLength={4}
                    onChange={(e) => setDocRefLast4(e.target.value)}
                    placeholder="4821"
                  />
                </div>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-[var(--sk-radius-md)] border border-dashed border-[var(--sk-border-strong)] bg-[var(--sk-bg-surface)] px-4 py-3 text-center text-xs hover:bg-[var(--sk-bg-subtle)]">
                  <UploadCloud className="h-4 w-4 text-[var(--sk-text-brand)]" />
                  <span className="mt-1 font-semibold">
                    {docUploading ? 'Staging document preview...' : 'Upload ID Preview (Optional, Off-Chain)'}
                  </span>
                  <input type="file" accept="image/*" onChange={handleKycPreviewUpload} className="hidden" />
                </label>
                {docPreviewUrl && (
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--sk-trust)]">
                    <FileCheck2 className="h-3.5 w-3.5" /> Identity document preview attached for off-chain KYC review.
                  </p>
                )}
              </div>
            )}

            {/* Freelancer-Specific Onboarding Fields */}
            {role === 'freelancer' && (
              <div className="space-y-4 rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-5">
                <h3 className="font-display text-sm font-bold text-[var(--sk-text-primary)]">
                  Freelancer Skills &amp; Portfolio
                </h3>
                <div>
                  <p className="mb-2 text-xs font-medium text-[var(--sk-text-secondary)]">
                    Select Primary Service Categories *
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SERVICE_CATEGORIES.map((cat) => {
                      const active = selectedSkills.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleSkill(cat)}
                          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                            active
                              ? 'bg-[var(--sk-bg-brand)] text-white'
                              : 'border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] text-[var(--sk-text-secondary)]'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                  {errors.skills && <p className="mt-1 text-xs text-[var(--sk-danger)]">{errors.skills}</p>}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Experience Level"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    placeholder="e.g. 3+ years"
                  />
                  <Input
                    label="Portfolio URL / GitHub / Behance"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://portfolio.example.com"
                  />
                </div>
              </div>
            )}

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[var(--sk-text-secondary)]">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-[var(--sk-bg-brand)]"
              />
              <span>
                I agree to the{' '}
                <Link to="/terms" className="font-semibold text-[var(--sk-text-brand)] underline">
                  Terms &amp; Conditions
                </Link>{' '}
                and{' '}
                <Link to="/privacy" className="font-semibold text-[var(--sk-text-brand)] underline">
                  Privacy Policy
                </Link>
                , and understand sandbox OTP/KYC steps are local demonstrations.
              </span>
            </label>
            {errors.terms && <p className="text-xs text-[var(--sk-danger)]">{errors.terms}</p>}

            <div className="flex justify-between gap-3">
              <Button type="button" variant="secondary" onClick={() => setStep(1)}>
                Back to Roles
              </Button>
              <Button type="submit" loading={loading}>
                Send Mobile Verification OTP <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>
        )}

        {/* STEP 3: OTP Verification */}
        {step === 3 && (
          <form
            onSubmit={handleCompleteRegistration}
            className="space-y-6 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card sm:p-8"
          >
            <TrustNoticeBanner kind="demo" />

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--sk-radius-lg)] bg-[var(--sk-bg-canvas)] p-4 text-xs">
              <div>
                <p className="font-semibold text-[var(--sk-text-primary)]">
                  Simulated OTP sent to {mobile}
                </p>
                <p className="text-[var(--sk-text-muted)]">
                  Enter demo code <span className="font-mono font-bold">123456</span> (or <span className="font-mono font-bold">4829</span>).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="font-semibold text-[var(--sk-text-brand)] hover:underline"
              >
                Edit Details
              </button>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-[var(--sk-text-primary)]">
                Enter 6-Digit Demo OTP
              </label>
              <OtpInput value={otpCode} onChange={setOtpCode} length={6} />
              {errors.otp && <p className="mt-2 text-xs text-[var(--sk-danger)]">{errors.otp}</p>}
              {errors.submit && <p className="mt-2 text-xs text-[var(--sk-danger)]">{errors.submit}</p>}
              {otpSuccess && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--sk-trust)]">
                  <CheckCircle2 className="h-4 w-4" /> {otpSuccess}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={resendSeconds > 0}
                onClick={handleResendOtp}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sk-text-brand)] disabled:text-[var(--sk-text-muted)]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {resendSeconds > 0 ? `Resend OTP in ${resendSeconds}s` : 'Resend Demo OTP'}
              </button>

              <Button type="submit" size="lg" loading={loading}>
                <ShieldCheck className="h-4 w-4" /> Verify &amp; Open Workspace
              </Button>
            </div>
          </form>
        )}
      </div>
    </PublicLayout>
  );
}

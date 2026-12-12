import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  FileCheck2,
  LogOut,
  MapPin,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  UploadCloud,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Select, TextArea } from '../components/ui/Input';
import { OtpInput } from '../components/ui/OtpInput';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAppContext } from '../app/providers';
import { authService } from '../services/authService';
import { listingService } from '../services/listingService';
import { isLiveApiConfigured } from '../services/apiClient';
import { formatDateTime } from '../lib/formatters';

export function ProfilePage() {
  const { user, refreshUser, pushToast, signOut } = useAppContext();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [city, setCity] = useState(user?.city || 'Bengaluru');
  const [phone, setPhone] = useState(user?.phone || '9876543210');
  const [bio, setBio] = useState(user?.bio || '');
  const [track, setTrack] = useState<'BUYER' | 'SELLER' | 'FREELANCER'>(
    user?.role === 'freelancer' ? 'FREELANCER' : user?.role === 'seller' ? 'SELLER' : 'BUYER'
  );
  const [avatarPreview, setAvatarPreview] = useState<string>('');

  const [otpInput, setOtpInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpChannel, setOtpChannel] = useState<'mobile' | 'email'>('mobile');

  const [docType, setDocType] = useState('PAN');
  const [docRefLast4, setDocRefLast4] = useState('4821');
  const [kycPreviewUrl, setKycPreviewUrl] = useState<string>('');
  const [kycUploading, setKycUploading] = useState(false);
  const [resubmitting, setResubmitting] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!user) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <h1 className="font-display text-2xl font-bold">Sign in to manage your profile &amp; KYC</h1>
          <Link to="/login" className="mt-4 inline-block">
            <Button>Go to Sign In</Button>
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarPreview(URL.createObjectURL(file));
    pushToast({ tone: 'neutral', title: 'Profile image preview updated' });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (isLiveApiConfigured()) {
        const cleanBio = bio.replace(/^\[Freelancer\]\s*/i, '').trim();
        await authService.updateProfile({
          name,
          city,
          bio: track === 'FREELANCER' ? `[Freelancer] ${cleanBio}` : cleanBio,
          phone,
          accountTrack:
            user.role === 'admin'
              ? undefined
              : track === 'FREELANCER'
              ? 'SELLER'
              : track,
        });
        try {
          if (track === 'FREELANCER') {
            localStorage.setItem(`sellkaro_role_pref_${user.id}`, 'freelancer');
          } else {
            localStorage.removeItem(`sellkaro_role_pref_${user.id}`);
          }
        } catch {
          // ignore
        }
        await refreshUser();
      }
      pushToast({ tone: 'trust', title: 'Profile updated successfully' });
    } catch (err: any) {
      pushToast({ tone: 'danger', title: 'Update failed', description: err?.message });
    } finally {
      setSaving(false);
    }
  };

  const handleSendOtp = async () => {
    const res = await authService.sendOtp(otpChannel === 'mobile' ? phone : user.email || phone, otpChannel);
    setOtpSent(true);
    setOtpInput('');
    pushToast({ tone: 'neutral', title: res.message });
  };

  const handleVerifyOtp = async () => {
    const cleaned = otpInput.trim();
    if (cleaned !== '4829' && cleaned !== '123456') {
      pushToast({ tone: 'warn', title: 'Enter demo OTP 123456 or 4829' });
      return;
    }
    try {
      const res = await authService.verifyOtp(cleaned, otpChannel);
      if (res.verified) {
        await refreshUser();
        setOtpSent(false);
        pushToast({ tone: 'trust', title: `${otpChannel === 'mobile' ? 'Mobile' : 'Email'} OTP verified (Demo)` });
      }
    } catch (err: any) {
      pushToast({ tone: 'warn', title: err?.message || 'OTP verification failed' });
    }
  };

  const handleKycDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setKycUploading(true);
    try {
      const uploaded = await listingService.uploadEvidenceFiles(files.slice(0, 1));
      if (uploaded[0]) {
        setKycPreviewUrl(uploaded[0].previewUrl);
        pushToast({ tone: 'trust', title: 'KYC document image staged locally for preview' });
      }
    } catch {
      setKycPreviewUrl(URL.createObjectURL(files[0]));
    } finally {
      setKycUploading(false);
    }
  };

  const handleSubmitKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isLiveApiConfigured()) {
        await authService.submitKyc({ docType, docRefLast4, city });
        await refreshUser();
      }
      setResubmitting(false);
      pushToast({
        tone: 'trust',
        title: 'Demo KYC submitted for Admin Review',
        description: 'Identity commitment queued for IdentityRegistry.',
      });
    } catch (err: any) {
      pushToast({ tone: 'danger', title: 'KYC submission failed', description: err?.message });
    }
  };

  const isRejectedKyc = user.kycStatusDemo === 'Rejected (Demo)' || user.credential.status === 'Revoked';
  const showKycForm = user.kycStatusDemo === 'Not Submitted' || resubmitting || !isRejectedKyc;

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Profile Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-[var(--sk-bg-brand)] bg-[var(--sk-bg-brand-soft)] flex items-center justify-center">
              {avatarPreview ? (
                <img src={avatarPreview} alt={user.name} className="h-full w-full object-cover" />
              ) : (
                <span className="font-display text-xl font-extrabold text-[var(--sk-text-brand)]">
                  {user.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-[var(--sk-text-primary)]">{user.name}</h1>
                <Badge
                  tone={
                    user.credential.status === 'Active'
                      ? 'trust'
                      : user.credential.status === 'Revoked'
                      ? 'danger'
                      : 'warn'
                  }
                >
                  <ShieldCheck className="h-3 w-3" /> Credential {user.credential.status}
                </Badge>
              </div>
              <p className="mt-1 font-mono text-xs text-[var(--sk-text-muted)]">
                {user.email || user.handle} · {user.city} · Role: {user.role.toUpperCase()}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--sk-radius-md)] border border-[var(--sk-border-strong)] bg-[var(--sk-bg-canvas)] px-3 py-2 text-xs font-semibold hover:bg-[var(--sk-bg-subtle)]">
              <UploadCloud className="h-3.5 w-3.5" /> Change Photo
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
            <Link
              to={
                user.role === 'freelancer'
                  ? '/freelancer'
                  : user.role === 'seller'
                  ? '/seller'
                  : user.role === 'admin'
                  ? '/admin'
                  : '/buyer'
              }
            >
              <Button size="sm">Open {user.role.toUpperCase()} Dashboard</Button>
            </Link>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                signOut();
                navigate('/');
              }}
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </Button>
          </div>
        </div>

        <TrustNoticeBanner kind="demo" />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Profile Completion + Blockchain Credential Card */}
          <div className="space-y-6 lg:col-span-7">
            <form
              onSubmit={handleSaveProfile}
              className="space-y-4 rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card"
            >
              <h2 className="font-display text-lg font-bold">Profile Completion &amp; Preferences</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} />
                <Input label="City / Location" value={city} onChange={(e) => setCity(e.target.value)} />
                <Input label="Mobile Number" value={phone} onChange={(e) => setPhone(e.target.value)} />
                {user.role !== 'admin' && (
                  <Select
                    label="Preferred Marketplace Role"
                    value={track}
                    onChange={(e) => setTrack(e.target.value as 'BUYER' | 'SELLER' | 'FREELANCER')}
                    options={[
                      { label: 'Buyer (Browse & Order)', value: 'BUYER' },
                      { label: 'Seller (Electronics)', value: 'SELLER' },
                      { label: 'Freelancer (Online Services)', value: 'FREELANCER' },
                    ]}
                  />
                )}
              </div>
              <TextArea label="Bio & Hardware / Service Focus" value={bio} onChange={(e) => setBio(e.target.value)} />
              <Button type="submit" loading={saving}>
                Save Profile Settings
              </Button>
            </form>

            {/* Blockchain-Backed Seller Credential Status */}
            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold">Blockchain Seller Credential</h2>
                <Badge
                  tone={
                    user.credential.status === 'Active'
                      ? 'trust'
                      : user.credential.status === 'Revoked'
                      ? 'danger'
                      : user.credential.status === 'Pending'
                      ? 'warn'
                      : 'neutral'
                  }
                >
                  {user.credential.status}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
                Possible states in IdentityRegistry: <span className="font-semibold">Unverified</span>,{' '}
                <span className="font-semibold">Pending</span>, <span className="font-semibold">Active</span>,{' '}
                <span className="font-semibold">Revoked</span>. Personal documents stay strictly off-chain.
              </p>

              <dl className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3">
                  <dt className="text-[var(--sk-text-muted)]">Credential ID</dt>
                  <dd className="mt-0.5 font-mono font-semibold">{user.credential.credentialId}</dd>
                </div>
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3">
                  <dt className="text-[var(--sk-text-muted)]">Registry &amp; Expiry</dt>
                  <dd className="mt-0.5 font-medium">
                    {user.credential.registry} · {formatDateTime(user.credential.expiresAt)}
                  </dd>
                </div>
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3 sm:col-span-2">
                  <dt className="text-[var(--sk-text-muted)]">Non-PII Commitment Hash</dt>
                  <dd className="mt-0.5 font-mono break-all text-[11px]">
                    {user.credential.onChainCommitment}
                  </dd>
                </div>
                <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3 sm:col-span-2">
                  <dt className="text-[var(--sk-text-muted)]">On-Chain Transaction Hash</dt>
                  <dd className="mt-0.5 font-mono break-all text-[11px]">
                    {user.credential.txHash || 'Pending Hardhat transaction or off-chain demo'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Right: OTP Verification + Seller KYC Document Upload & Review Status */}
          <div className="space-y-6 lg:col-span-5">
            {/* 6-Digit OTP Verification */}
            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 font-display text-base font-bold">
                  <Smartphone className="h-4 w-4 text-[var(--sk-text-brand)]" />
                  Contact OTP Verification (Demo)
                </h2>
                <Badge tone={user.mobileVerifiedDemo ? 'trust' : 'warn'}>
                  {user.mobileVerifiedDemo ? 'Verified (Demo)' : 'Unverified'}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="OTP Channel"
                  value={otpChannel}
                  onChange={(e) => setOtpChannel(e.target.value as 'mobile' | 'email')}
                  className="h-8 rounded-[var(--sk-radius-sm)] border border-[var(--sk-border-subtle)] px-2 text-xs"
                >
                  <option value="mobile">Mobile ({phone})</option>
                  <option value="email">Email ({user.email || 'account'})</option>
                </select>
                <Button type="button" size="sm" variant="secondary" onClick={handleSendOtp}>
                  Send Demo OTP
                </Button>
              </div>
              {otpSent && (
                <div className="space-y-2.5 pt-2">
                  <OtpInput
                    value={otpInput}
                    onChange={setOtpInput}
                    length={6}
                    label="Enter 123456 (or 4829)"
                  />
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setOtpInput('123456')}
                      className="font-mono text-[11px] font-semibold text-[var(--sk-text-brand)]"
                    >
                      Auto-fill 123456
                    </button>
                    <Button type="button" size="sm" onClick={handleVerifyOtp}>
                      Verify OTP
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Seller KYC Workflow */}
            <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-5 shadow-card space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 font-display text-base font-bold">
                  <MapPin className="h-4 w-4 text-[var(--sk-trust)]" />
                  Seller KYC Verification (Demo)
                </h2>
                <Badge
                  tone={
                    user.kycStatusDemo === 'Verified (Demo)'
                      ? 'trust'
                      : user.kycStatusDemo === 'Rejected (Demo)'
                      ? 'danger'
                      : 'warn'
                  }
                >
                  {user.kycStatusDemo}
                </Badge>
              </div>

              {/* Admin Review Status Feedback */}
              <div className="rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-3 text-xs">
                {user.kycStatusDemo === 'Verified (Demo)' ? (
                  <p className="flex items-center gap-1.5 text-[var(--sk-trust)] font-semibold">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Admin Reviewer Approved: Identity credential is Active.
                  </p>
                ) : isRejectedKyc ? (
                  <div className="space-y-2 text-[var(--sk-danger)]">
                    <p className="flex items-center gap-1.5 font-semibold">
                      <ShieldAlert className="h-4 w-4 shrink-0" />
                      Rejected / Revoked by Reviewer: Upload clearer ID document to resubmit.
                    </p>
                    <Button size="sm" variant="secondary" onClick={() => setResubmitting(true)}>
                      <RefreshCw className="h-3.5 w-3.5" /> Resubmit KYC Document
                    </Button>
                  </div>
                ) : (
                  <p className="flex items-center gap-1.5 text-[var(--sk-warn)] font-semibold">
                    <Clock className="h-4 w-4 shrink-0" />
                    Status: {user.kycStatusDemo}. Demo submissions route to Admin KYC Queue.
                  </p>
                )}
              </div>

              {showKycForm && (
                <form onSubmit={handleSubmitKyc} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <Select
                      label="Document Type"
                      value={docType}
                      onChange={(e) => setDocType(e.target.value)}
                      options={[
                        { label: 'PAN Card (Demo)', value: 'PAN' },
                        { label: 'Aadhaar (Demo)', value: 'AADHAAR' },
                        { label: 'Passport (Demo)', value: 'PASSPORT' },
                        { label: 'Driver License (Demo)', value: 'DRIVING_LICENSE' },
                      ]}
                    />
                    <Input
                      label="Last 4 Digits"
                      value={docRefLast4}
                      onChange={(e) => setDocRefLast4(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--sk-text-primary)]">
                      Identity Document Image (Off-chain Preview)
                    </label>
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-[var(--sk-radius-lg)] border border-dashed border-[var(--sk-border-strong)] bg-[var(--sk-bg-canvas)] px-4 py-4 text-center text-xs hover:bg-[var(--sk-bg-subtle)]">
                      <UploadCloud className="h-5 w-5 text-[var(--sk-text-brand)]" />
                      <span className="mt-1 font-semibold">
                        {kycUploading ? 'Uploading document...' : 'Select JPEG / PNG / WebP ID preview'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => void handleKycDocUpload(e)}
                        className="hidden"
                      />
                    </label>
                    {kycPreviewUrl && (
                      <div className="mt-2 overflow-hidden rounded-[var(--sk-radius-md)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-2">
                        <img
                          src={kycPreviewUrl}
                          alt="KYC Document Preview"
                          className="max-h-36 w-full rounded object-contain"
                        />
                        <p className="mt-1 flex items-center gap-1 text-[10px] text-[var(--sk-trust)]">
                          <FileCheck2 className="h-3 w-3" /> Document preview ready (never stored on-chain)
                        </p>
                      </div>
                    )}
                  </div>

                  <Button type="submit" size="sm" fullWidth>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Submit Demo KYC for Review
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, UploadCloud, X, RefreshCw } from 'lucide-react';
import { SellerLayout } from '../layouts/SellerLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Select, TextArea } from '../components/ui/Input';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAppContext } from '../app/providers';
import {
  CONDITION_GRADES,
  PRODUCT_CATEGORIES,
  SERVICE_CATEGORIES,
} from '../config/constants';
import { validateEvidenceFile } from '../lib/validators';
import { listingService } from '../services/listingService';
import { MarketplaceKind, ProductCondition } from '../types/product';

interface UploadedEvidence {
  id: string;
  name: string;
  previewUrl: string;
  status: 'uploaded' | 'error';
  errorMsg?: string;
}

export function ListingWizardPage() {
  const { user, pushToast } = useAppContext();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [kind, setKind] = useState<MarketplaceKind>('product');

  // Product fields
  const [brand, setBrand] = useState('Apple');
  const [model, setModel] = useState('');
  const [variant, setVariant] = useState('256GB · Unlocked');
  const [productCat, setProductCat] = useState<string>(PRODUCT_CATEGORIES[0]);
  const [condition, setCondition] = useState<ProductCondition>('Very Good');
  const [priceInr, setPriceInr] = useState('68000');
  const [knownDefects, setKnownDefects] = useState('');
  const [accessories, setAccessories] = useState('Original box, USB-C cable');

  // Service fields
  const [serviceTitle, setServiceTitle] = useState('');
  const [serviceCat, setServiceCat] = useState<string>(SERVICE_CATEGORIES[0]);
  const [deliveryDays, setDeliveryDays] = useState('5');
  const [serviceSummary, setServiceSummary] = useState('');

  // Seller-tested checklist
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    'Power-on & boot': true,
    'Charging port & adapter': true,
    'Display & touch': true,
    'Camera & Face ID / biometrics': true,
    'Speaker & microphone': true,
  });

  const [uploads, setUploads] = useState<UploadedEvidence[]>([
    {
      id: 'demo-ev-1',
      name: 'studio-front-sample.jpg (Demo)',
      previewUrl: '/images/phone-studio.jpg',
      status: 'uploaded',
    },
  ]);
  const [formError, setFormError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const next: UploadedEvidence[] = files.map((file) => {
      const err = validateEvidenceFile(file);
      return {
        id: `up-${Date.now()}-${file.name}`,
        name: file.name,
        previewUrl: err ? '' : URL.createObjectURL(file),
        status: err ? 'error' : 'uploaded',
        errorMsg: err ?? undefined,
      };
    });
    setUploads((prev) => [...prev, ...next]);
  };

  const handleNext = () => {
    setFormError('');
    if (step === 1) {
      if (kind === 'product' && (!model.trim() || Number(priceInr) <= 0)) {
        setFormError('Enter product model and valid INR price.');
        return;
      }
      if (kind === 'service' && (!serviceTitle.trim() || Number(priceInr) <= 0)) {
        setFormError('Enter service title and valid starting INR price.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (uploads.filter((u) => u.status === 'uploaded').length === 0) {
        setFormError('Upload at least one valid evidence photo or portfolio visual.');
        return;
      }
      setStep(3);
    }
  };

  const handlePublish = async () => {
    const now = new Date().toISOString();
    if (kind === 'product') {
      const id = `SK-P-${Math.floor(2000 + Math.random() * 7000)}`;
      await listingService.createProductListing({
        id,
        kind: 'product',
        title: `${brand} ${model} · ${variant}`,
        brand,
        model,
        variant,
        category: productCat as (typeof PRODUCT_CATEGORIES)[number],
        priceInr: Number(priceInr),
        condition,
        location: user?.city ? `${user.city}, India` : 'Bengaluru, KA',
        images: ['/images/phone-studio.jpg'],
        knownDefects: knownDefects.trim()
          ? knownDefects.split(',').map((s) => s.trim())
          : ['None declared by seller'],
        accessories: accessories.split(',').map((s) => s.trim()),
        specs: { Variant: variant, SellerChecklistCompleted: 'Yes (Seller-Tested)' },
        sellerId: user?.id ?? 'usr-seller-01',
        sellerName: user?.name ?? 'Riya Kapoor',
        sellerCredentialId: user?.credential.credentialId ?? 'SK-ID-2204',
        sellerCredentialStatus: user?.credential.status ?? 'Active',
        reportId: 'SK-R-9042',
        reportStatus: 'Human Review',
        createdAt: now,
        isDemo: true,
      });
      pushToast({
        tone: 'trust',
        title: 'Product listing published (Demo)',
        description: 'Queued for QuickCheck review.',
      });
      navigate(`/products/${id}`);
    } else {
      const id = `SK-S-${Math.floor(3000 + Math.random() * 6000)}`;
      await listingService.createServiceListing({
        id,
        kind: 'service',
        title: serviceTitle,
        category: serviceCat as (typeof SERVICE_CATEGORIES)[number],
        startingPriceInr: Number(priceInr),
        deliveryDays: Number(deliveryDays) || 5,
        deliveryMode: 'Remote',
        location: `${user?.city || 'Bengaluru'}, India (Remote)`,
        images: ['/images/service-workspace.jpg'],
        summary: serviceSummary || 'Milestone-backed online service created via listing wizard.',
        deliverableProofs: ['Signed milestone deliverable', 'Code or design handoff package'],
        packages: [
          {
            id: 'pkg-basic',
            name: 'Basic',
            priceInr: Number(priceInr),
            deliveryDays: Number(deliveryDays) || 5,
            revisions: 1,
            summary: 'Core deliverable milestone',
            deliverables: ['Primary deliverable', '1 revision'],
          },
          {
            id: 'pkg-standard',
            name: 'Standard',
            priceInr: Math.round(Number(priceInr) * 1.6),
            deliveryDays: (Number(deliveryDays) || 5) + 3,
            revisions: 2,
            summary: 'Extended deliverable + review walkthrough',
            deliverables: ['Full scope deliverable', 'Walkthrough call', '2 revisions'],
          },
        ],
        freelancerId: user?.id ?? 'usr-seller-01',
        freelancerName: user?.name ?? 'Riya Kapoor',
        freelancerCredentialId: user?.credential.credentialId ?? 'SK-ID-2204',
        freelancerCredentialStatus: user?.credential.status ?? 'Active',
        verificationScopeNote: 'Identity credential verified (Demo).',
        createdAt: now,
        isDemo: true,
      });
      pushToast({
        tone: 'trust',
        title: 'Online service published (Demo)',
      });
      navigate(`/services/${id}`);
    }
  };

  return (
    <SellerLayout>
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="neutral">STEP {step} OF 3</Badge>
            <h1 className="mt-2 font-display text-2xl font-bold">
              Create Listing or Online Service
            </h1>
          </div>
          <div className="flex gap-2">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                  step >= n
                    ? 'bg-[var(--sk-bg-brand)] text-white'
                    : 'bg-[var(--sk-bg-subtle)] text-[var(--sk-text-muted)]'
                }`}
              >
                {n}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card sm:p-8">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
                  Marketplace Track
                </span>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(
                    [
                      ['product', 'Second-Hand Electronics', 'Phones, laptops, cameras with QuickCheck'],
                      ['service', 'Online Digital Service', 'Milestone-backed freelance scopes & tiers'],
                    ] as const
                  ).map(([val, title, desc]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setKind(val)}
                      className={`rounded-[var(--sk-radius-lg)] border p-4 text-left transition-colors ${
                        kind === val
                          ? 'border-[var(--sk-bg-brand)] bg-[var(--sk-bg-brand-soft)]'
                          : 'border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)]'
                      }`}
                    >
                      <p className="font-display text-sm font-bold">{title}</p>
                      <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">{desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {kind === 'product' ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Select
                    label="Category"
                    value={productCat}
                    onChange={(e) => setProductCat(e.target.value)}
                    options={PRODUCT_CATEGORIES.map((c) => ({ label: c, value: c }))}
                  />
                  <Input label="Brand" value={brand} onChange={(e) => setBrand(e.target.value)} />
                  <Input
                    label="Model Name"
                    placeholder="e.g. iPhone 15 Pro"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                  />
                  <Input
                    label="Variant / Storage"
                    value={variant}
                    onChange={(e) => setVariant(e.target.value)}
                  />
                  <Select
                    label="Seller-Declared Condition"
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as ProductCondition)}
                    options={CONDITION_GRADES.map((c) => ({ label: c, value: c }))}
                  />
                  <Input
                    label="Price (INR)"
                    type="number"
                    value={priceInr}
                    onChange={(e) => setPriceInr(e.target.value)}
                  />
                  <div className="sm:col-span-2">
                    <TextArea
                      label="Known Defects (Required transparency — comma separated)"
                      placeholder="e.g. Faint scuff on bottom corner, battery 91%"
                      value={knownDefects}
                      onChange={(e) => setKnownDefects(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="Included Accessories"
                      value={accessories}
                      onChange={(e) => setAccessories(e.target.value)}
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Input
                      label="Service Title"
                      placeholder="e.g. React + TypeScript Frontend Performance Audit"
                      value={serviceTitle}
                      onChange={(e) => setServiceTitle(e.target.value)}
                    />
                  </div>
                  <Select
                    label="Service Category"
                    value={serviceCat}
                    onChange={(e) => setServiceCat(e.target.value)}
                    options={SERVICE_CATEGORIES.map((c) => ({ label: c, value: c }))}
                  />
                  <Input
                    label="Starting Basic Tier Price (INR)"
                    type="number"
                    value={priceInr}
                    onChange={(e) => setPriceInr(e.target.value)}
                  />
                  <Input
                    label="Delivery SLA (Days)"
                    type="number"
                    value={deliveryDays}
                    onChange={(e) => setDeliveryDays(e.target.value)}
                  />
                  <div className="sm:col-span-2">
                    <TextArea
                      label="Scope & Deliverables Summary"
                      placeholder="Describe exact deliverables and review milestones..."
                      value={serviceSummary}
                      onChange={(e) => setServiceSummary(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-lg font-semibold">
                  {kind === 'product'
                    ? 'Guided Evidence Upload (JPG, PNG, WebP, MP4 ≤ 10MB)'
                    : 'Portfolio & Deliverable Proof Upload'}
                </h2>
                <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-[var(--sk-radius-lg)] border-2 border-dashed border-[var(--sk-border-strong)] bg-[var(--sk-bg-canvas)] px-6 py-8 text-center hover:bg-[var(--sk-bg-subtle)]">
                  <UploadCloud className="h-7 w-7 text-[var(--sk-text-brand)]" />
                  <span className="mt-2 text-sm font-semibold">
                    Select photos or short video evidence
                  </span>
                  <span className="mt-1 text-xs text-[var(--sk-text-muted)]">
                    Validated locally against backend upload constraints (Demo)
                  </span>
                  <input
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.webp,.mp4"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>

                <div className="mt-4 space-y-2">
                  {uploads.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between rounded-[var(--sk-radius-md)] border border-[var(--sk-border-subtle)] p-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        {u.previewUrl && (
                          <img
                            src={u.previewUrl}
                            alt=""
                            className="h-10 w-12 rounded object-cover"
                          />
                        )}
                        <div>
                          <p className="font-medium">{u.name}</p>
                          {u.errorMsg && <p className="text-[var(--sk-danger)]">{u.errorMsg}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={u.status === 'uploaded' ? 'trust' : 'danger'}>
                          {u.status === 'uploaded' ? 'Ready' : 'Rejected'}
                        </Badge>
                        {u.status === 'error' && (
                          <button
                            type="button"
                            onClick={() =>
                              setUploads((prev) => prev.filter((item) => item.id !== u.id))
                            }
                            aria-label="Retry remove"
                            className="p-1 text-[var(--sk-text-muted)]"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setUploads((prev) => prev.filter((item) => item.id !== u.id))
                          }
                          aria-label="Remove upload"
                          className="p-1 text-[var(--sk-text-muted)] hover:text-[var(--sk-danger)]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {kind === 'product' && (
                <div className="rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-4">
                  <h3 className="font-display text-sm font-semibold">
                    Seller-Tested Functional Checklist
                  </h3>
                  <p className="mt-1 text-xs text-[var(--sk-text-secondary)]">
                    These are seller-reported tests, not independent hardware diagnostics.
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {Object.entries(checklist).map(([label, checked]) => (
                      <label key={label} className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setChecklist((prev) => ({ ...prev, [label]: e.target.checked }))
                          }
                          className="h-4 w-4"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[var(--sk-trust)]">
                <CheckCircle2 className="h-5 w-5" />
                <h2 className="font-display text-lg font-semibold">Review &amp; Publish (Demo)</h2>
              </div>
              <dl className="grid grid-cols-1 gap-3 rounded-[var(--sk-radius-lg)] bg-[var(--sk-bg-canvas)] p-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-[var(--sk-text-muted)]">Listing Type</dt>
                  <dd className="font-semibold capitalize">{kind}</dd>
                </div>
                <div>
                  <dt className="text-[var(--sk-text-muted)]">Title</dt>
                  <dd className="font-semibold">
                    {kind === 'product' ? `${brand} ${model}` : serviceTitle}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--sk-text-muted)]">Price (INR)</dt>
                  <dd className="font-semibold">₹{priceInr}</dd>
                </div>
                <div>
                  <dt className="text-[var(--sk-text-muted)]">Evidence Items</dt>
                  <dd className="font-semibold">
                    {uploads.filter((u) => u.status === 'uploaded').length} uploaded
                  </dd>
                </div>
              </dl>
              <TrustNoticeBanner kind="ai" />
            </div>
          )}

          {formError && (
            <p className="mt-4 text-xs font-medium text-[var(--sk-danger)]" role="alert">
              {formError}
            </p>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-[var(--sk-border-subtle)] pt-5">
            <Button
              variant="secondary"
              disabled={step === 1}
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
            >
              Back
            </Button>
            {step < 3 ? (
              <Button onClick={handleNext}>Continue</Button>
            ) : (
              <Button onClick={handlePublish}>Publish Listing (Demo)</Button>
            )}
          </div>
        </div>
      </div>
    </SellerLayout>
  );
}

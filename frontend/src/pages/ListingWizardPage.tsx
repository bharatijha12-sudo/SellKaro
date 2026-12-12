import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Film,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';
import { SellerLayout } from '../layouts/SellerLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Select, TextArea } from '../components/ui/Input';
import { SmartVideo } from '../components/ui/SmartVideo';
import { TrustNoticeBanner } from '../features/trust/TrustNoticeBanner';
import { useAppContext } from '../app/providers';
import {
  CONDITION_GRADES,
  ELECTRONICS_CATEGORIES_META,
  PRODUCT_CATEGORIES,
  SERVICE_CATEGORIES,
} from '../config/constants';
import { validateEvidenceFile } from '../lib/validators';
import { listingService } from '../services/listingService';
import { trustService } from '../services/trustService';
import { isLiveApiConfigured } from '../services/apiClient';
import { MarketplaceKind, ProductCondition } from '../types/product';
import { ChecklistItem, ConditionReport } from '../types/report';

interface UploadedEvidence {
  id: string;
  name: string;
  url: string;
  previewUrl: string;
  mimeType: string;
  status: 'uploaded' | 'error';
  errorMsg?: string;
}

const WIZARD_10_STEPS = [
  'Basic Info',
  'Brand & Model',
  'Specifications',
  'Condition',
  'Upload Photos',
  'Upload Videos',
  'AI Screening',
  'Review Report',
  'Confirm Listing',
  'Publish',
];

export function ListingWizardPage() {
  const { user, pushToast } = useAppContext();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState<number>(1);
  const [kind, setKind] = useState<MarketplaceKind>('product');

  // Step 1–4 Product fields
  const [titleOverride, setTitleOverride] = useState('');
  const [productCat, setProductCat] = useState<string>(
    searchParams.get('category') || PRODUCT_CATEGORIES[0]
  );
  const [brand, setBrand] = useState(searchParams.get('brand') || 'Apple');
  const [model, setModel] = useState('');
  const [variant, setVariant] = useState('256GB · Unlocked');
  const [storageSpec, setStorageSpec] = useState('256 GB');
  const [displaySpec, setDisplaySpec] = useState('OLED / High-refresh display');
  const [batteryHealth, setBatteryHealth] = useState('92% (Seller screenshot)');
  const [priceInr, setPriceInr] = useState('54000');
  const [city, setCity] = useState(user?.city || 'Bengaluru');
  const [condition, setCondition] = useState<ProductCondition>('Very Good');
  const [knownDefects, setKnownDefects] = useState('');
  const [accessories, setAccessories] = useState('Original box, USB-C cable');
  const [description, setDescription] = useState('');

  // Freelance Service creation option
  const [serviceTitle, setServiceTitle] = useState('');
  const [serviceCat, setServiceCat] = useState<string>(SERVICE_CATEGORIES[0]);
  const [deliveryDays, setDeliveryDays] = useState('5');
  const [serviceSummary, setServiceSummary] = useState('');

  const catMeta =
    ELECTRONICS_CATEGORIES_META.find((m) => m.name === productCat) ??
    ELECTRONICS_CATEGORIES_META[0];

  // Step 5–6 Photo & Video Uploads
  const [photoUploads, setPhotoUploads] = useState<UploadedEvidence[]>([
    {
      id: 'ev-sample-1',
      name: `${catMeta.slug}-studio-sample.jpg`,
      url: catMeta.image,
      previewUrl: catMeta.image,
      mimeType: 'image/jpeg',
      status: 'uploaded',
    },
  ]);
  const [videoUploads, setVideoUploads] = useState<UploadedEvidence[]>([]);
  const [uploading, setUploading] = useState(false);

  const [checklist, setChecklist] = useState<ChecklistItem[]>([
    { id: 'c1', label: 'Power-on & boot', status: 'Pass', notes: 'Boots normally' },
    { id: 'c2', label: 'Charging port & adapter', status: 'Pass', notes: 'Charges consistently' },
    { id: 'c3', label: 'Display & touchscreen', status: 'Pass', notes: 'Responsive touch' },
    { id: 'c4', label: 'Camera & biometrics', status: 'Pass', notes: 'Focus & capture working' },
    { id: 'c5', label: 'Speaker & microphone', status: 'Pass', notes: 'Clear audio' },
    { id: 'c6', label: 'Known defects disclosed', status: 'Pass', notes: 'Upfront disclosure' },
  ]);

  // Step 7–10 AI & Publish
  const [createdListingId, setCreatedListingId] = useState<string | null>(null);
  const [aiProcessing, setAiProcessing] = useState(false);
  const [generatedReport, setGeneratedReport] = useState<ConditionReport | null>(null);
  const [confirmedAccuracy, setConfirmedAccuracy] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const qCat = searchParams.get('category');
    const qBrand = searchParams.get('brand');
    if (qCat) setProductCat(qCat);
    if (qBrand) setBrand(qBrand);
  }, [searchParams]);

  const handleUploadFiles = async (files: File[], target: 'photo' | 'video') => {
    if (files.length === 0) return;
    setFormError('');
    const validFiles: File[] = [];
    const rejected: UploadedEvidence[] = [];

    for (const file of files) {
      const err = validateEvidenceFile(file);
      if (err) {
        rejected.push({
          id: `err-${Date.now()}-${file.name}`,
          name: file.name,
          url: '',
          previewUrl: '',
          mimeType: file.type,
          status: 'error',
          errorMsg: err,
        });
      } else {
        validFiles.push(file);
      }
    }

    if (rejected.length > 0) {
      if (target === 'photo') setPhotoUploads((p) => [...p, ...rejected]);
      else setVideoUploads((p) => [...p, ...rejected]);
    }

    if (validFiles.length > 0) {
      try {
        setUploading(true);
        const uploaded = await listingService.uploadEvidenceFiles(validFiles);
        const mapped: UploadedEvidence[] = uploaded.map((u) => ({
          id: u.id,
          name: u.name,
          url: u.url,
          previewUrl: u.previewUrl,
          mimeType: u.mimeType,
          status: 'uploaded',
        }));
        if (target === 'photo') setPhotoUploads((p) => [...p, ...mapped]);
        else setVideoUploads((p) => [...p, ...mapped]);
        pushToast({ tone: 'trust', title: `${mapped.length} ${target} file(s) uploaded` });
      } catch (err: any) {
        setFormError(err?.message || 'Upload failed.');
      } finally {
        setUploading(false);
      }
    }
  };

  const handleNext = () => {
    setFormError('');
    if (kind === 'service') {
      if (step === 1 && (!serviceTitle.trim() || Number(priceInr) <= 0)) {
        setFormError('Enter a service title and valid INR price.');
        return;
      }
      setStep((s) => (s === 1 ? 10 : Math.min(10, s + 1)));
      return;
    }

    if (step === 1 && (!city.trim() || Number(priceInr) <= 0)) {
      setFormError('Enter your city and a valid asking price in INR.');
      return;
    }
    if (step === 2 && (!brand.trim() || !model.trim())) {
      setFormError('Enter both device brand and model name.');
      return;
    }
    if (step === 5 && photoUploads.filter((u) => u.status === 'uploaded').length === 0) {
      setFormError('Upload at least one clear product photograph.');
      return;
    }
    if (step === 9 && !confirmedAccuracy) {
      setFormError('Please confirm accuracy of your declared condition before continuing.');
      return;
    }
    setStep((s) => Math.min(10, s + 1));
  };

  const handleRunAiScreening = async () => {
    setFormError('');
    setAiProcessing(true);
    try {
      const defectsArr = knownDefects.trim()
        ? knownDefects.split(',').map((s) => s.trim()).filter(Boolean)
        : ['None declared by seller'];
      const accArr = accessories
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const allUploaded = [...photoUploads, ...videoUploads].filter((u) => u.status === 'uploaded');
      const mediaUrls = allUploaded.map((u) => u.url);
      const listingTitle =
        titleOverride.trim() || `${brand.trim()} ${model.trim()} · ${variant.trim() || condition}`;

      let listingId = createdListingId;
      if (!listingId) {
        const created = await listingService.createProductListing({
          id: `SK-P-${Math.floor(2000 + Math.random() * 7000)}`,
          kind: 'product',
          title: listingTitle,
          description:
            description.trim() ||
            `${brand} ${model} (${variant}) in ${condition} condition. Battery: ${batteryHealth}.`,
          brand: brand.trim(),
          model: model.trim(),
          variant: variant.trim(),
          category: productCat,
          priceInr: Number(priceInr),
          condition,
          batteryHealth,
          location: `${city.trim()}, India`,
          images: mediaUrls.length > 0 ? mediaUrls : [catMeta.image],
          knownDefects: defectsArr,
          accessories: accArr,
          specs: {
            Storage: storageSpec,
            Display: displaySpec,
            BatteryHealth: batteryHealth,
            Variant: variant,
          },
          sellerChecklist: checklist,
          sellerId: user?.id ?? 'usr-seller-01',
          sellerName: user?.name ?? 'Seller',
          sellerCredentialId: user?.credential.credentialId ?? 'SK-ID-PENDING',
          sellerCredentialStatus: user?.credential.status ?? 'Pending',
          reportId: null,
          reportStatus: 'Human Review',
          createdAt: new Date().toISOString(),
          isDemo: !isLiveApiConfigured(),
        });
        listingId = created.id;
        setCreatedListingId(listingId);
      }

      if (isLiveApiConfigured()) {
        const { report } = await trustService.runQuickCheck({
          listingId,
          category: productCat,
          brand: brand.trim(),
          model: model.trim(),
          variant: variant.trim(),
          condition,
          knownDefects: defectsArr,
          accessories: accArr,
          summary: description.trim() || `${brand} ${model} (${condition})`,
          checklist,
          evidencePhotos: allUploaded.map((u, idx) => ({
            id: `ev-${idx + 1}`,
            label: u.name,
            url: u.url,
            capturedSource: u.mimeType.startsWith('video/')
              ? 'Seller-uploaded product video'
              : 'Seller-uploaded photo',
          })),
        });
        setGeneratedReport(report);
      } else {
        setGeneratedReport({
          reportId: `SK-R-${Math.floor(1000 + Math.random() * 8999)}`,
          version: 'v1.0',
          listingId,
          listingTitle: `${brand} ${model}`,
          sellerCredentialId: user?.credential.credentialId ?? 'SK-ID-PENDING',
          issuer: 'SellKaro Verification Service (Offline Fallback)',
          createdAt: new Date().toISOString(),
          status: 'Human Review',
          evidencePhotos: allUploaded.map((u, idx) => ({
            id: `ev-${idx + 1}`,
            label: u.name,
            url: u.previewUrl,
            capturedSource: 'Seller-uploaded media',
          })),
          sellerDeclared: {
            condition,
            knownDefects: defectsArr,
            accessories: accArr,
            summary: description || `${brand} ${model}`,
          },
          sellerTested: {
            disclaimer: 'Seller-reported functional checklist; not a lab diagnosis.',
            checklist,
          },
          aiObservation: {
            disclaimer: 'Offline AI fallback active; uncertain items route to human review.',
            ocrExtracted: { DeclaredModel: `${brand} ${model}` },
            findings: [
              {
                id: 'ai-1',
                area: 'Submitted Evidence Screening',
                observation: `${allUploaded.length} media file(s) staged for human reviewer verification.`,
                confidenceLabel: 'Uncertain — Needs Human Review',
                mismatchFlagged: false,
              },
            ],
            requiresHumanReview: true,
          },
          professionalInspection: {
            performed: false,
            inspectorNote: 'No physical lab teardown performed.',
          },
          unverifiedItems: [
            'Internal motherboard and liquid indicators',
            'True chemical battery degradation beyond screenshots',
          ],
          blockchainProof: {
            registry: 'ProductRegistry',
            reportHash: '0xoffline0000sha256',
            txReference: 'Off-chain fallback',
            anchoredAt: new Date().toISOString(),
            limitationNote: 'Hash proves integrity of report data, not physical truth.',
          },
          isDemo: true,
        });
      }

      pushToast({
        tone: 'trust',
        title: 'AI condition screening completed',
        description: 'Inspection report ready for your review.',
      });
      setStep(8);
    } catch (err: any) {
      setFormError(err?.message || 'AI condition screening failed.');
    } finally {
      setAiProcessing(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      if (kind === 'service') {
        const created = await listingService.createServiceListing({
          id: `SK-S-${Math.floor(3000 + Math.random() * 6000)}`,
          kind: 'service',
          title: serviceTitle,
          category: serviceCat as (typeof SERVICE_CATEGORIES)[number],
          startingPriceInr: Number(priceInr),
          deliveryDays: Number(deliveryDays) || 5,
          deliveryMode: 'Remote',
          location: `${city}, India (Remote)`,
          images: ['/images/service-workspace.jpg'],
          summary: serviceSummary || 'Milestone-backed freelance service package.',
          deliverableProofs: ['Signed milestone deliverable'],
          packages: [
            {
              id: 'pkg-basic',
              name: 'Basic',
              priceInr: Number(priceInr),
              deliveryDays: Number(deliveryDays) || 5,
              revisions: 2,
              summary: serviceSummary || 'Primary deliverable milestone',
              deliverables: ['Core deliverable & documentation'],
            },
          ],
          freelancerId: user?.id ?? 'usr-seller-01',
          freelancerName: user?.name ?? 'Freelancer',
          freelancerCredentialId: user?.credential.credentialId ?? 'SK-ID-PENDING',
          freelancerCredentialStatus: user?.credential.status ?? 'Pending',
          verificationScopeNote: 'Freelancer identity verified via IdentityRegistry.',
          createdAt: new Date().toISOString(),
          isDemo: false,
        });
        pushToast({ tone: 'trust', title: 'Freelance service published!' });
        navigate(`/services/${created.id}`);
        return;
      }

      pushToast({
        tone: 'trust',
        title: 'Product listing published live!',
        description: generatedReport
          ? `Condition Report ${generatedReport.reportId} attached.`
          : 'Listing saved.',
      });
      navigate(createdListingId ? `/products/${createdListingId}` : '/seller');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <SellerLayout>
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Badge tone="brand">
              {kind === 'product'
                ? `STEP ${step} OF 10 · ${WIZARD_10_STEPS[step - 1]}`
                : 'FREELANCE SERVICE LISTING'}
            </Badge>
            <h1 className="mt-2 font-display text-2xl font-bold">
              {kind === 'product' ? 'Sell Your Product' : 'Publish a Freelance Service'}
            </h1>
          </div>
          {generatedReport && (
            <Badge tone="trust">
              <FileCheck2 className="h-3 w-3" /> Report {generatedReport.reportId}
            </Badge>
          )}
        </div>

        {/* 10-Step Progress Bar */}
        {kind === 'product' && (
          <div className="mb-6 grid grid-cols-2 gap-1.5 sm:grid-cols-5 lg:grid-cols-10">
            {WIZARD_10_STEPS.map((label, idx) => {
              const num = idx + 1;
              const active = step === num;
              const done = step > num;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    if (num <= step) setStep(num);
                  }}
                  className={`rounded-[var(--sk-radius-md)] border px-2 py-2 text-left transition-colors ${
                    active
                      ? 'border-[var(--sk-bg-brand)] bg-[var(--sk-bg-brand-soft)] text-[var(--sk-text-brand)]'
                      : done
                      ? 'border-[var(--sk-trust)]/40 bg-[var(--sk-trust-soft)] text-[var(--sk-trust)]'
                      : 'border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] text-[var(--sk-text-muted)]'
                  }`}
                >
                  <span className="block font-mono text-[10px] font-bold">
                    {num < 10 ? `0${num}` : num}
                  </span>
                  <span className="block truncate text-[10px] font-semibold">{label}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="rounded-[var(--sk-radius-xl)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-6 shadow-card sm:p-8">
          {/* STEP 1: Basic Product Info (or Service switch) */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    ['product', 'Second-Hand Electronics', '10-step listing + photo/video AI screening'],
                    ['service', 'Online Digital Service', 'Publish tiered freelance service packages'],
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

              {kind === 'product' ? (
                <div className="space-y-4">
                  <h2 className="font-display text-lg font-bold">Step 1: Basic Product Information</h2>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    {ELECTRONICS_CATEGORIES_META.map((cat) => (
                      <button
                        key={cat.slug}
                        type="button"
                        onClick={() => {
                          setProductCat(cat.name);
                          setBrand(cat.sampleBrands[0] || 'Apple');
                          setPhotoUploads([
                            {
                              id: `ev-sample-${cat.slug}`,
                              name: `${cat.slug}-studio-sample.jpg`,
                              url: cat.image,
                              previewUrl: cat.image,
                              mimeType: 'image/jpeg',
                              status: 'uploaded',
                            },
                          ]);
                        }}
                        className={`rounded-[var(--sk-radius-lg)] border p-2 text-left transition-all ${
                          productCat === cat.name
                            ? 'border-[var(--sk-bg-brand)] bg-[var(--sk-bg-brand-soft)] shadow-sm'
                            : 'border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)]'
                        }`}
                      >
                        <img
                          src={cat.image}
                          alt={cat.name}
                          className="aspect-[4/3] w-full rounded-[var(--sk-radius-sm)] object-cover"
                        />
                        <p className="mt-1.5 truncate font-display text-xs font-bold">
                          {cat.shortLabel || cat.name}
                        </p>
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Input
                      label="Listing Headline (optional)"
                      placeholder="Auto-built from Brand & Model if empty"
                      value={titleOverride}
                      onChange={(e) => setTitleOverride(e.target.value)}
                    />
                    <Input
                      label="Asking Price (INR)"
                      type="number"
                      value={priceInr}
                      onChange={(e) => setPriceInr(e.target.value)}
                    />
                    <Input label="City / Location" value={city} onChange={(e) => setCity(e.target.value)} />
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
                      value={serviceSummary}
                      onChange={(e) => setServiceSummary(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Brand & Model */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold">Step 2: Brand &amp; Model</h2>
              <div className="flex flex-wrap gap-2">
                {catMeta.sampleBrands.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBrand(b)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      brand === b
                        ? 'border-[var(--sk-bg-brand)] bg-[var(--sk-bg-brand-soft)] text-[var(--sk-text-brand)]'
                        : 'border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)]'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input label="Brand" value={brand} onChange={(e) => setBrand(e.target.value)} />
                <Input
                  label="Model Name"
                  placeholder="e.g. iPhone 15 Pro / MacBook Pro M3"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Variant / Edition"
                    value={variant}
                    onChange={(e) => setVariant(e.target.value)}
                    placeholder="e.g. 256GB · Natural Titanium · Unlocked"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Product Specifications */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold">Step 3: Product Specifications</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input label="Storage / RAM" value={storageSpec} onChange={(e) => setStorageSpec(e.target.value)} />
                <Input label="Display / Hardware Spec" value={displaySpec} onChange={(e) => setDisplaySpec(e.target.value)} />
                <Input
                  label="Battery Health (if applicable)"
                  value={batteryHealth}
                  onChange={(e) => setBatteryHealth(e.target.value)}
                />
                <Input
                  label="Included Accessories (comma separated)"
                  value={accessories}
                  onChange={(e) => setAccessories(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* STEP 4: Product Condition & Checklist */}
          {step === 4 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold">Step 4: Product Condition &amp; Checklist</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  label="Condition Grade"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as ProductCondition)}
                  options={CONDITION_GRADES.map((c) => ({ label: c, value: c }))}
                />
                <Input
                  label="Known Cosmetic / Functional Defects"
                  placeholder="e.g. Faint 2mm rail scuff (or leave empty)"
                  value={knownDefects}
                  onChange={(e) => setKnownDefects(e.target.value)}
                />
                <div className="sm:col-span-2">
                  <TextArea
                    label="Condition Summary Notes"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Ownership age, repair history, original box details..."
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--sk-text-muted)]">
                  Seller Functional Checklist
                </p>
                {checklist.map((item, idx) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 items-center gap-2 rounded-[var(--sk-radius-md)] bg-[var(--sk-bg-canvas)] p-2.5 sm:grid-cols-12"
                  >
                    <span className="text-xs font-semibold sm:col-span-4">{item.label}</span>
                    <select
                      value={item.status}
                      onChange={(e) => {
                        const val = e.target.value as ChecklistItem['status'];
                        setChecklist((p) => p.map((c, i) => (i === idx ? { ...c, status: val } : c)));
                      }}
                      className="h-8 rounded border border-[var(--sk-border-subtle)] px-2 text-xs sm:col-span-3"
                    >
                      <option value="Pass">Pass</option>
                      <option value="Issue Noted">Issue Noted</option>
                      <option value="Not Checked">Not Checked</option>
                    </select>
                    <input
                      type="text"
                      value={item.notes}
                      onChange={(e) => {
                        const val = e.target.value;
                        setChecklist((p) => p.map((c, i) => (i === idx ? { ...c, notes: val } : c)));
                      }}
                      className="h-8 rounded border border-[var(--sk-border-subtle)] px-2.5 text-xs sm:col-span-5"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 5: Upload Photographs */}
          {step === 5 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold">Step 5: Upload Product Photographs</h2>
              <p className="text-xs text-[var(--sk-text-secondary)]">
                Upload clear JPEG, PNG, or WebP photos (up to 10 MB each). Files are saved via
                POST /api/uploads and screened by OpenCV.
              </p>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-[var(--sk-radius-lg)] border-2 border-dashed border-[var(--sk-border-strong)] bg-[var(--sk-bg-canvas)] px-6 py-8 text-center hover:bg-[var(--sk-bg-subtle)]">
                <UploadCloud className="h-7 w-7 text-[var(--sk-text-brand)]" />
                <span className="mt-2 text-sm font-semibold">
                  {uploading ? 'Uploading photos...' : 'Select device photographs'}
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleUploadFiles(Array.from(e.target.files ?? []), 'photo')}
                  className="sr-only"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {photoUploads.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between rounded-[var(--sk-radius-md)] border border-[var(--sk-border-subtle)] p-2.5 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {u.previewUrl && (
                        <img src={u.previewUrl} alt={u.name} className="h-12 w-14 rounded object-cover" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{u.name}</p>
                        {u.errorMsg && <p className="text-[var(--sk-danger)]">{u.errorMsg}</p>}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPhotoUploads((p) => p.filter((x) => x.id !== u.id))}
                      aria-label="Remove photo"
                      className="p-1 text-[var(--sk-text-muted)] hover:text-[var(--sk-danger)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 6: Upload Product Videos */}
          {step === 6 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold">
                Step 6: Upload Product Inspection Video (Optional MP4)
              </h2>
              <p className="text-xs text-[var(--sk-text-secondary)]">
                Upload a short MP4 demonstrating screen wake, ports, or hardware operation (≤ 10
                MB). Uploaded videos appear directly in your Product Detail gallery.
              </p>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-[var(--sk-radius-lg)] border-2 border-dashed border-[var(--sk-border-strong)] bg-[var(--sk-bg-canvas)] px-6 py-8 text-center hover:bg-[var(--sk-bg-subtle)]">
                <Film className="h-7 w-7 text-[var(--sk-text-brand)]" />
                <span className="mt-2 text-sm font-semibold">
                  {uploading ? 'Uploading video...' : 'Select MP4 inspection video (or Continue to skip)'}
                </span>
                <input
                  type="file"
                  accept="video/mp4"
                  onChange={(e) => void handleUploadFiles(Array.from(e.target.files ?? []), 'video')}
                  className="sr-only"
                />
              </label>

              {videoUploads.map((v) => (
                <div
                  key={v.id}
                  className="space-y-2 rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{v.name}</span>
                    <Badge tone={v.status === 'uploaded' ? 'trust' : 'danger'}>{v.status}</Badge>
                  </div>
                  {v.status === 'uploaded' && v.previewUrl && (
                    <SmartVideo
                      src={v.previewUrl}
                      poster={photoUploads[0]?.previewUrl || '/images/phone-studio.jpg'}
                      alt={v.name}
                      mode="interactive"
                      autoPlay={false}
                      loop={false}
                      muted={false}
                      aspectClassName="aspect-video rounded-[var(--sk-radius-md)]"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* STEP 7: AI Condition Screening */}
          {step === 7 && (
            <div className="space-y-5">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                <Cpu className="h-5 w-5 text-[var(--sk-text-brand)]" />
                Step 7: Submit Evidence to AI Condition Screening
              </h2>
              <div className="rounded-[var(--sk-radius-lg)] bg-[var(--sk-bg-canvas)] p-4 text-xs space-y-1.5">
                <p><strong>Product:</strong> {brand} {model} ({productCat}) · ₹{priceInr}</p>
                <p><strong>Uploaded Evidence:</strong> {photoUploads.filter((u) => u.status === 'uploaded').length} photo(s), {videoUploads.filter((u) => u.status === 'uploaded').length} video(s)</p>
                <p><strong>Verification Bridge:</strong> POST /api/quickcheck/analyze → Python OpenCV/AI → Canonical SHA-256 → ProductRegistry.</p>
              </div>
              <TrustNoticeBanner kind="ai" />
              <Button size="lg" onClick={handleRunAiScreening} loading={aiProcessing}>
                <Cpu className="h-4 w-4" />
                {aiProcessing ? 'Running OpenCV & AI QuickCheck...' : 'Run AI Condition Screening'}
              </Button>
            </div>
          )}

          {/* STEP 8: Review Inspection Report */}
          {step === 8 && generatedReport && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold">
                  Step 8: Review Inspection Report ({generatedReport.reportId})
                </h2>
                <Badge tone={generatedReport.status === 'Active' ? 'trust' : 'warn'}>
                  {generatedReport.status}
                </Badge>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                <div className="rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-4 space-y-2">
                  <p className="font-semibold text-[var(--sk-text-primary)]">AI Findings</p>
                  {generatedReport.aiObservation.findings.map((f) => (
                    <div key={f.id} className="rounded bg-[var(--sk-bg-surface)] p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{f.area}</span>
                        <Badge tone={f.mismatchFlagged ? 'warn' : 'trust'}>{f.confidenceLabel}</Badge>
                      </div>
                      <p className="mt-1 text-[var(--sk-text-secondary)]">{f.observation}</p>
                    </div>
                  ))}
                  {generatedReport.aiObservation.mediaQuality &&
                    generatedReport.aiObservation.mediaQuality.length > 0 && (
                      <div className="pt-2 border-t border-[var(--sk-border-subtle)] space-y-1">
                        <p className="font-semibold">OpenCV Media Quality Checks:</p>
                        {generatedReport.aiObservation.mediaQuality.map((mq, i) => (
                          <div key={i} className="flex items-center justify-between font-mono text-[11px]">
                            <span>{mq.evidenceId || `Frame ${i + 1}`} (Blur {mq.blurScore?.toFixed?.(0) ?? '—'})</span>
                            <Badge tone={mq.passed ? 'trust' : 'warn'}>{mq.passed ? 'OK' : 'Warning'}</Badge>
                          </div>
                        ))}
                      </div>
                    )}
                </div>

                <div className="rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-canvas)] p-4 space-y-2">
                  <p className="font-semibold text-[var(--sk-text-primary)]">Unverified Hardware Limits &amp; Hash</p>
                  <ul className="space-y-1 text-[var(--sk-text-secondary)]">
                    {generatedReport.unverifiedItems.slice(0, 4).map((u) => (
                      <li key={u} className="flex items-start gap-1.5">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sk-warn)]" />
                        <span>{u}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 rounded bg-[var(--sk-bg-surface)] p-2.5 font-mono text-[11px]">
                    <span className="text-[var(--sk-text-muted)]">SHA-256 Digest:</span>
                    <p className="break-all font-semibold">{generatedReport.blockchainProof.reportHash}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 9: Confirm Listing */}
          {step === 9 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold">Step 9: Confirm Listing &amp; Evidence Accuracy</h2>
              <dl className="grid grid-cols-1 gap-3 rounded-[var(--sk-radius-lg)] bg-[var(--sk-bg-canvas)] p-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-[var(--sk-text-muted)]">Product Title</dt>
                  <dd className="font-semibold">{titleOverride || `${brand} ${model} · ${variant}`}</dd>
                </div>
                <div>
                  <dt className="text-[var(--sk-text-muted)]">Asking Price &amp; Condition</dt>
                  <dd className="font-semibold">₹{priceInr} · {condition}</dd>
                </div>
                <div>
                  <dt className="text-[var(--sk-text-muted)]">Report Reference</dt>
                  <dd className="font-mono font-semibold">{generatedReport?.reportId || 'Pending'}</dd>
                </div>
                <div>
                  <dt className="text-[var(--sk-text-muted)]">Registry Status</dt>
                  <dd className="font-semibold">{generatedReport?.status || 'Human Review'}</dd>
                </div>
              </dl>

              <label className="flex items-start gap-2.5 text-xs text-[var(--sk-text-secondary)]">
                <input
                  type="checkbox"
                  checked={confirmedAccuracy}
                  onChange={(e) => setConfirmedAccuracy(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[var(--sk-border-strong)]"
                />
                <span>
                  I confirm that my declared specifications, known defects, photos, and videos
                  accurately represent the device at listing time.
                </span>
              </label>
            </div>
          )}

          {/* STEP 10: Publish Listing */}
          {step === 10 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[var(--sk-trust)]">
                <CheckCircle2 className="h-5 w-5" />
                <h2 className="font-display text-lg font-bold">Step 10: Publish Listing</h2>
              </div>
              <p className="text-sm text-[var(--sk-text-secondary)]">
                {kind === 'product'
                  ? `Your listing and Condition Report (${generatedReport?.reportId || 'Draft'}) are ready to view live on SellKaro.`
                  : `Your freelance service package "${serviceTitle}" is ready to publish to /services.`}
              </p>
              <div className="flex items-center gap-2 text-xs text-[var(--sk-text-muted)]">
                <ShieldCheck className="h-4 w-4 text-[var(--sk-trust)]" />
                <span>Buyers can inspect evidence, verify SHA-256 hashes, and order cleanly.</span>
              </div>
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
              disabled={step === 1 || aiProcessing || publishing}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              Back
            </Button>

            {kind === 'service' ? (
              step < 10 ? (
                <Button onClick={handleNext}>Continue</Button>
              ) : (
                <Button onClick={handlePublish} loading={publishing}>
                  Publish Freelance Service
                </Button>
              )
            ) : step === 7 ? (
              <span className="text-xs text-[var(--sk-text-muted)]">
                Run AI condition screening above to advance
              </span>
            ) : step < 10 ? (
              <Button onClick={handleNext}>Continue</Button>
            ) : (
              <Button onClick={handlePublish} loading={publishing}>
                Publish &amp; View Listing
              </Button>
            )}
          </div>
        </div>
      </div>
    </SellerLayout>
  );
}

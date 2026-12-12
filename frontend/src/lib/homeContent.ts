import {
  Cpu,
  FileCheck2,
  PackageCheck,
  QrCode,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  UserCheck,
} from 'lucide-react';

export const DEMO_VIDEO_DEFAULT_POSTER = '/images/hero-banner-devices.jpg';

export const HOW_IT_WORKS_6_STEPS = [
  {
    step: 1,
    icon: Search,
    title: 'Browse products',
    layer: '10 Categories & Services',
    summary:
      'Search across 10 electronics categories or filter milestone-backed freelance services by price, condition, and credential state.',
    detail:
      'Every card separates participant identity status from listing condition status so you never mistake a verified seller for a verified device.',
  },
  {
    step: 2,
    icon: UserCheck,
    title: 'Verify seller',
    layer: 'IdentityRegistry',
    summary:
      'Open the seller’s public profile to inspect KYC status (Unverified, Pending, Active, or Revoked) and IdentityRegistry commitment.',
    detail:
      'Personal documents and phone numbers remain strictly off-chain; smart contracts track only non-PII credential state.',
  },
  {
    step: 3,
    icon: FileCheck2,
    title: 'Check product evidence',
    layer: 'AI QuickCheck + SHA-256',
    summary:
      'Review Seller-Declared defects, 6-point functional checklist, OpenCV photo screening, and verify the SHA-256 hash on ProductRegistry.',
    detail:
      'Uncertain images route to Human Review. Hidden motherboard or chemical battery wear remain honestly marked in Unverified Limits.',
  },
  {
    step: 4,
    icon: ShoppingBag,
    title: 'Place order',
    layer: 'TransactionRegistry',
    summary:
      'Confirm delivery PIN serviceability on the map picker and complete sandbox checkout to lock order and report references.',
    detail:
      'In this hackathon prototype, checkout is simulated without collecting real payment card credentials or holding fiat escrow.',
  },
  {
    step: 5,
    icon: Truck,
    title: 'Track delivery',
    layer: 'Live Dispatch Milestones',
    summary:
      'Follow Seller Confirmed, Dispatched / In Transit, and Out for Delivery updates logged sequentially in the order timeline.',
    detail:
      'Each lifecycle step is recorded in TransactionRegistry when Hardhat Localhost is connected.',
  },
  {
    step: 6,
    icon: PackageCheck,
    title: 'Confirm receipt',
    layer: 'Delivery OTP + 48h Dispute',
    summary:
      'Inspect the physical gadget and enter the Buyer Delivery OTP upon handover—or raise an evidence-backed dispute within 48 hours.',
    detail:
      'Human reviewers—never AI or smart contracts—evaluate unboxing photos against the baseline Condition Report.',
  },
];

export const FEATURE_TRUST_BLOCKS = [
  {
    key: 'identity',
    icon: ShieldCheck,
    title: 'Seller Identity Verification',
    mode: 'Human Governed',
    description:
      'Sellers complete demo OTP verification and submit identity references reviewed by Admin moderators before receiving Active credentials.',
    boundary: 'Non-PII hash & Active/Pending/Revoked status anchored in IdentityRegistry.',
  },
  {
    key: 'ai',
    icon: Cpu,
    title: 'AI-Assisted Condition Checking',
    mode: 'Automated Screening',
    description:
      'Python FastAPI + OpenCV checks photo sharpness, brightness, glare, and duplicates, then flags inconsistent OCR claims.',
    boundary: 'Screens visible evidence only; uncertain frames escalate to human moderators.',
  },
  {
    key: 'media',
    icon: PackageCheck,
    title: 'Evidence & Media Verification',
    mode: '4-Layer Separation',
    description:
      'Condition Reports strictly separate Seller-Declared defects, Seller-Tested checks, AI observations, and Unverified hardware limits.',
    boundary: 'Internal motherboard & hidden liquid wear are explicitly marked unverified.',
  },
  {
    key: 'blockchain',
    icon: QrCode,
    title: 'Blockchain-Backed Report Hashes',
    mode: 'Automated Integrity',
    description:
      'Canonical SHA-256 hashes of every Condition Report are registered in ProductRegistry and verifiable publicly via QR scan.',
    boundary: 'Proves data has not changed since anchoring—not that seller claims are true.',
  },
  {
    key: 'disputes',
    icon: Truck,
    title: 'Delivery OTP & Human Arbitration',
    mode: 'Human Governed',
    description:
      'Delivery OTP completion records handover in TransactionRegistry, with a 48-hour window for evidence-backed disputes.',
    boundary: 'Disputes are adjudicated by human reviewers in DisputeRegistry, never by AI.',
  },
];

export const APP_NAME = 'SellKaro';

export const TRUST_NOTICES = {
  noDefectGuarantee:
    'SellKaro never claims a product or service is "100% verified" or "defect-free". Reports show exactly what was checked, who supplied the evidence, and what remains unverified.',
  aiLimitation:
    'AI-assisted QuickCheck observations extract visible details and flag inconsistencies. They are not hardware diagnoses or fraud verdicts; uncertain findings route to human review.',
  hashLimitation:
    'A blockchain hash match proves that the retrieved report matches the content registered on-chain — not that the original claim was true.',
  demoSimulation:
    'DEMO / SANDBOX MODE: OTP verification, KYC checks, payment checkout, and Polygon testnet registry proofs are isolated frontend simulations while backend contracts are finalized.',
  addressLimitation:
    'PIN-code serviceability and OpenStreetMap pin selection verify delivery consistency only, not proof of residence.',
};

export const PRODUCT_CATEGORIES = [
  'Smartphones',
  'Laptops',
  'Audio & Studio',
  'Cameras',
  'Tablets',
] as const;

export const SERVICE_CATEGORIES = [
  'Frontend & Web',
  'UI/UX Design',
  'Smart Contracts & Audit',
  'AI & Data Workflows',
  'Mobile & QA',
] as const;

export const CONDITION_GRADES = ['Like New', 'Very Good', 'Good', 'Fair'] as const;

export const ACCEPTED_EVIDENCE_FORMATS = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4'];
export const MAX_EVIDENCE_FILE_MB = 10;

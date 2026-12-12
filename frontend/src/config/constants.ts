export const APP_NAME = 'SellKaro';

export type SellKaroThemeId = 'editorial' | 'emerald' | 'commerce' | 'midnight';

export interface SellKaroThemeOption {
  id: SellKaroThemeId;
  name: string;
  shortName: string;
  tagline: string;
  swatches: [string, string, string];
}

export const SELLKARO_THEMES: SellKaroThemeOption[] = [
  {
    id: 'editorial',
    name: 'Vibrant Editorial',
    shortName: 'Editorial',
    tagline: 'Coral pink · cream · burgundy',
    swatches: ['#E85D68', '#F48C42', '#FFF9F2'],
  },
  {
    id: 'emerald',
    name: 'Luxury Emerald',
    shortName: 'Emerald',
    tagline: 'Deep emerald · ivory · gold',
    swatches: ['#0F5E46', '#C5A059', '#FAF8F1'],
  },
  {
    id: 'commerce',
    name: 'Modern Commerce',
    shortName: 'Commerce',
    tagline: 'Violet · electric blue · white',
    swatches: ['#7C3AED', '#2563EB', '#F8F8FD'],
  },
  {
    id: 'midnight',
    name: 'Premium Midnight',
    shortName: 'Midnight',
    tagline: 'Charcoal · purple · cyan',
    swatches: ['#9333EA', '#22D3EE', '#13141C'],
  },
];

export const HERO_MEDIA = {
  poster: '/images/hero-editorial-devices.jpg',
  fallbackImage: '/images/hero-banner-devices.jpg',
  videoSrc: '/videos/hero-showcase.webm',
  alt: 'SellKaro second-hand laptop, smartphone, and headphones studio showcase',
};

export const HERO_VIDEO = {
  src: '/videos/hero-showcase.webm',
  poster: '/images/hero-editorial-devices.jpg',
  alt: 'SellKaro curated electronics showcase demonstration loop',
};

export interface DemoVideoAsset {
  id: string;
  title: string;
  category: string;
  duration: string;
  src: string;
  poster: string;
  description: string;
}

export const SHOWCASE_VIDEOS: DemoVideoAsset[] = [
  {
    id: 'vid-phone',
    title: 'Smartphone Surface, Screen & Battery Check',
    category: 'Device Walkthrough (Demo)',
    duration: '0:05',
    src: '/videos/inspection-smartphone.webm',
    poster: '/images/phone-studio.jpg',
    description:
      'Illustrative inspection walkthrough demonstrating clean framing of screen uniformity, frame wear, and battery screenshot evidence.',
  },
  {
    id: 'vid-laptop',
    title: 'Laptop Display, USB-C Port & Monitor Screening',
    category: 'Inspection Demo',
    duration: '0:05',
    src: '/videos/inspection-laptop.webm',
    poster: '/images/laptop-studio.jpg',
    description:
      'Illustrative walkthrough showing how hinges, display coating, and port checks map into Seller-Tested checklist items.',
  },
  {
    id: 'vid-ai',
    title: 'AI QuickCheck OpenCV Guardrails & SHA-256 Registry',
    category: 'Verification Flow (Demo)',
    duration: '0:05',
    src: '/videos/ai-quickcheck-walkthrough.webm',
    poster: '/images/camera-studio.jpg',
    description:
      'Overview of blur, glare, brightness, and duplicate detection in OpenCV plus SHA-256 report anchoring in ProductRegistry.',
  },
];

export const TRUST_NOTICES = {
  noDefectGuarantee:
    'SellKaro never claims a device is "100% verified" or "defect-free". Every Condition Report separates seller-declared specs, seller-tested checks, AI observations, and explicitly unverified hardware limits.',
  aiLimitation:
    'AI-assisted QuickCheck observations screen photo quality, extract visible OCR text, and flag inconsistencies. They are not internal hardware diagnoses or fraud verdicts; uncertain findings route to human review.',
  hashLimitation:
    'A blockchain hash match proves that the retrieved report matches the SHA-256 commitment registered on-chain — not that the original product claims were truthful.',
  demoSimulation:
    'PROTOTYPE TRANSPARENCY: Mobile/email OTP (4829 or 123456), KYC review, and sandbox checkout are clearly labelled local workflows. Condition report hashes, orders, and disputes integrate with the Express API & local Hardhat chain when running.',
  addressLimitation:
    'PIN-code serviceability and OpenStreetMap pin selection verify delivery consistency only, not proof of residence.',
};

export const PRODUCT_CATEGORIES = [
  'Smartphones',
  'Laptops',
  'Tablets',
  'Smartwatches',
  'Cameras',
  'Gaming consoles',
  'Monitors',
  'Speakers',
  'Earbuds and headphones',
  'Computer accessories',
] as const;

export interface ElectronicsCategoryMeta {
  name: string;
  shortLabel?: string;
  slug: string;
  image: string;
  tagline: string;
  sampleBrands: string[];
}

export const ELECTRONICS_CATEGORIES_META: ElectronicsCategoryMeta[] = [
  {
    name: 'Smartphones',
    slug: 'smartphones',
    image: '/images/phone-studio.jpg',
    tagline: 'Battery health screenshots & display checks',
    sampleBrands: ['Apple', 'Samsung', 'Google', 'OnePlus'],
  },
  {
    name: 'Laptops',
    slug: 'laptops',
    image: '/images/laptop-studio.jpg',
    tagline: 'Cycle count, ports & hinge evidence',
    sampleBrands: ['Apple', 'Lenovo', 'Dell', 'ASUS'],
  },
  {
    name: 'Tablets',
    slug: 'tablets',
    image: '/images/tablet-studio.jpg',
    tagline: 'OLED/LCD uniformity & stylus pairing',
    sampleBrands: ['Apple', 'Samsung', 'Xiaomi'],
  },
  {
    name: 'Smartwatches',
    slug: 'smartwatches',
    image: '/images/smartwatch-studio.jpg',
    tagline: 'Sapphire crystal & strap wear logs',
    sampleBrands: ['Apple', 'Garmin', 'Samsung'],
  },
  {
    name: 'Cameras',
    slug: 'cameras',
    image: '/images/camera-studio.jpg',
    tagline: 'Shutter count & optical clarity photos',
    sampleBrands: ['Fujifilm', 'Sony', 'Canon', 'Nikon'],
  },
  {
    name: 'Gaming consoles',
    shortLabel: 'Gaming',
    slug: 'gaming-consoles',
    image: '/images/console-studio.jpg',
    tagline: 'Controller drift & HDMI output checks',
    sampleBrands: ['Sony', 'Microsoft', 'Nintendo'],
  },
  {
    name: 'Computer accessories',
    shortLabel: 'Accessories',
    slug: 'computer-accessories',
    image: '/images/accessory-studio.jpg',
    tagline: 'Keyboards, mice, chargers & hubs',
    sampleBrands: ['Keychron', 'Logitech', 'Apple', 'Anker'],
  },
  {
    name: 'Monitors',
    shortLabel: 'Monitors & Displays',
    slug: 'monitors',
    image: '/images/monitor-studio.jpg',
    tagline: 'Dead-pixel grids & USB-C power delivery',
    sampleBrands: ['LG', 'Dell', 'BenQ', 'ASUS'],
  },
  {
    name: 'Earbuds and headphones',
    shortLabel: 'Audio & Headphones',
    slug: 'earbuds-and-headphones',
    image: '/images/audio-camera-studio.jpg',
    tagline: 'ANC seal, case charging & pad history',
    sampleBrands: ['Sony', 'Apple', 'Bose', 'Sennheiser'],
  },
  {
    name: 'Speakers',
    shortLabel: 'Speakers & Studio',
    slug: 'speakers',
    image: '/images/speaker-studio.jpg',
    tagline: 'Driver integrity & wireless pairing',
    sampleBrands: ['Sonos', 'Bose', 'Marshall', 'JBL'],
  },
];

export const SERVICE_CATEGORIES = [
  'Web development',
  'Graphic design',
  'UI/UX design',
  'Video editing',
  'Content writing',
  'Digital marketing',
  'Programming',
  'Other services',
] as const;

export const CONDITION_GRADES = ['Like New', 'Very Good', 'Good', 'Fair'] as const;

export const ACCEPTED_EVIDENCE_FORMATS = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4'];
export const MAX_EVIDENCE_FILE_MB = 10;

export const DEMO_ACCOUNTS = [
  {
    label: 'Buyer (Aarav Mehta)',
    role: 'buyer' as const,
    email: 'buyer@sellkaro.demo',
    password: 'Password123!',
  },
  {
    label: 'Seller (Riya Kapoor)',
    role: 'seller' as const,
    email: 'seller@sellkaro.demo',
    password: 'Password123!',
  },
  {
    label: 'Admin Reviewer (Ananya Rao)',
    role: 'admin' as const,
    email: 'admin@sellkaro.demo',
    password: 'Password123!',
  },
];

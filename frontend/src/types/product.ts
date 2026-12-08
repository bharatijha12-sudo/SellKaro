export type MarketplaceKind = 'product' | 'service';

export type ProductCondition = 'Like New' | 'Very Good' | 'Good' | 'Fair';

export type ProductCategory =
  | 'Smartphones'
  | 'Laptops'
  | 'Audio & Studio'
  | 'Cameras'
  | 'Tablets';

export type ServiceCategory =
  | 'Frontend & Web'
  | 'UI/UX Design'
  | 'Smart Contracts & Audit'
  | 'AI & Data Workflows'
  | 'Mobile & QA';

export interface ServicePackageTier {
  id: string;
  name: 'Basic' | 'Standard' | 'Pro';
  priceInr: number;
  deliveryDays: number;
  revisions: number;
  summary: string;
  deliverables: string[];
}

export interface ProductListing {
  id: string;
  kind: 'product';
  title: string;
  brand: string;
  model: string;
  variant: string;
  category: ProductCategory;
  priceInr: number;
  condition: ProductCondition;
  location: string;
  images: string[];
  knownDefects: string[];
  accessories: string[];
  specs: Record<string, string>;
  sellerId: string;
  sellerName: string;
  sellerCredentialId: string;
  sellerCredentialStatus: 'Active' | 'Pending' | 'Revoked' | 'Unverified';
  reportId: string | null;
  reportStatus: 'Active' | 'Human Review' | 'Superseded' | 'Revoked' | 'Unavailable';
  createdAt: string;
  isDemo: boolean;
}

export interface ServiceListing {
  id: string;
  kind: 'service';
  title: string;
  category: ServiceCategory;
  startingPriceInr: number;
  deliveryDays: number;
  deliveryMode: 'Remote' | 'Remote / Async';
  location: string;
  images: string[];
  summary: string;
  deliverableProofs: string[];
  packages: ServicePackageTier[];
  freelancerId: string;
  freelancerName: string;
  freelancerCredentialId: string;
  freelancerCredentialStatus: 'Active' | 'Pending' | 'Revoked' | 'Unverified';
  verificationScopeNote: string;
  createdAt: string;
  isDemo: boolean;
}

export type MarketplaceListing = ProductListing | ServiceListing;

export interface SearchFilters {
  kind: 'all' | MarketplaceKind;
  query: string;
  category: string;
  condition: string;
  reportFilter: 'all' | 'report-active' | 'human-review';
  credentialOnly: boolean;
  maxPriceInr: number | null;
  sortBy: 'newest' | 'price-asc' | 'price-desc';
}

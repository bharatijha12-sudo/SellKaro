export type MarketplaceKind = 'product' | 'service';

export type ProductCondition = 'Like New' | 'Very Good' | 'Good' | 'Fair';

export type ProductCategory =
  | 'Smartphones'
  | 'Laptops'
  | 'Tablets'
  | 'Smartwatches'
  | 'Earbuds and headphones'
  | 'Cameras'
  | 'Gaming consoles'
  | 'Speakers'
  | 'Monitors'
  | 'Computer accessories';

export type ServiceCategory =
  | 'Web development'
  | 'Graphic design'
  | 'UI/UX design'
  | 'Video editing'
  | 'Content writing'
  | 'Digital marketing'
  | 'Programming'
  | 'Other services'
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
  description?: string;
  brand: string;
  model: string;
  variant: string;
  category: ProductCategory | string;
  priceInr: number;
  condition: ProductCondition;
  batteryHealth?: string;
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
  flagged?: boolean;
  flagReason?: string | null;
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

import { DEMO_PRODUCTS, DEMO_SERVICES } from '../mocks/products';
import {
  MarketplaceListing,
  ProductCondition,
  ProductListing,
  SearchFilters,
  ServiceListing,
} from '../types/product';
import { apiRequest, apiUpload, isLiveApiConfigured, resolveAssetUrl } from './apiClient';

interface BackendListingDto {
  id: string;
  title: string;
  description: string;
  price: string | number;
  type: 'PRODUCT' | 'SERVICE';
  status: string;
  category?: string | null;
  location?: string | null;
  images?: string[] | null;
  condition?: 'NEW' | 'LIKE_NEW' | 'GOOD' | 'FAIR' | 'POOR' | null;
  brand?: string | null;
  model?: string | null;
  variant?: string | null;
  batteryHealth?: string | null;
  knownDefects?: string[] | null;
  accessories?: string[] | null;
  specs?: Record<string, string> | null;
  flagged?: boolean;
  flagReason?: string | null;
  ownerId: string;
  owner?: {
    id: string;
    name: string;
    credentialId?: string | null;
    credentialStatus?: string;
  } | null;
  latestReport?: {
    reportCode: string;
    status: string;
  } | null;
  createdAt: string;
}

interface BackendServiceDto {
  id: string;
  title: string;
  description: string;
  price: string | number;
  status: string;
  freelancerId: string;
  freelancer?: {
    id: string;
    name: string;
    credentialId?: string | null;
    credentialStatus?: string;
    city?: string | null;
  } | null;
  milestones?: {
    id: string;
    title: string;
    description?: string | null;
    amount: string | number;
    status: string;
  }[];
  createdAt: string;
}

function mapConditionToFrontend(c?: string | null): ProductCondition {
  switch (c) {
    case 'NEW':
    case 'LIKE_NEW':
      return 'Like New';
    case 'GOOD':
      return 'Very Good';
    case 'FAIR':
      return 'Good';
    case 'POOR':
      return 'Fair';
    default:
      return 'Very Good';
  }
}

export function mapConditionToBackend(c: ProductCondition): 'LIKE_NEW' | 'GOOD' | 'FAIR' | 'POOR' {
  switch (c) {
    case 'Like New':
      return 'LIKE_NEW';
    case 'Very Good':
      return 'GOOD';
    case 'Good':
      return 'FAIR';
    case 'Fair':
    default:
      return 'POOR';
  }
}

function mapCredStatus(s?: string): ProductListing['sellerCredentialStatus'] {
  switch ((s || '').toUpperCase()) {
    case 'ACTIVE':
      return 'Active';
    case 'PENDING':
      return 'Pending';
    case 'REVOKED':
      return 'Revoked';
    default:
      return 'Unverified';
  }
}

function mapReportStatus(s?: string): ProductListing['reportStatus'] {
  switch ((s || '').toUpperCase()) {
    case 'ACTIVE':
      return 'Active';
    case 'HUMAN_REVIEW':
    case 'HUMAN REVIEW':
      return 'Human Review';
    case 'SUPERSEDED':
      return 'Superseded';
    case 'REVOKED':
      return 'Revoked';
    default:
      return 'Unavailable';
  }
}

export function mapBackendListing(item: BackendListingDto): ProductListing {
  const images =
    Array.isArray(item.images) && item.images.length > 0
      ? item.images.map(resolveAssetUrl)
      : ['/images/phone-studio.jpg'];

  return {
    id: item.id,
    kind: 'product',
    title: item.title,
    description: item.description,
    brand: item.brand || 'Electronics',
    model: item.model || item.title,
    variant: item.variant || '',
    category: (item.category as ProductListing['category']) || 'Smartphones',
    priceInr: Number(item.price),
    condition: mapConditionToFrontend(item.condition),
    batteryHealth: item.batteryHealth || undefined,
    location: item.location || 'Bengaluru, KA',
    images,
    knownDefects:
      Array.isArray(item.knownDefects) && item.knownDefects.length > 0
        ? item.knownDefects
        : ['None declared by seller'],
    accessories:
      Array.isArray(item.accessories) && item.accessories.length > 0
        ? item.accessories
        : ['Standard charger / cable'],
    specs: item.specs || {},
    sellerId: item.ownerId,
    sellerName: item.owner?.name || 'SellKaro Seller',
    sellerCredentialId: item.owner?.credentialId || `SK-ID-${item.ownerId.slice(-4).toUpperCase()}`,
    sellerCredentialStatus: mapCredStatus(item.owner?.credentialStatus),
    reportId: item.latestReport?.reportCode || null,
    reportStatus: item.latestReport ? mapReportStatus(item.latestReport.status) : 'Unavailable',
    flagged: Boolean(item.flagged),
    flagReason: item.flagReason || null,
    createdAt: item.createdAt,
    isDemo: false,
  };
}

export function mapBackendService(svc: BackendServiceDto): ServiceListing {
  const basePrice = Number(svc.price) || 12000;
  const milestones = svc.milestones || [];
  const packages =
    milestones.length > 0
      ? milestones.slice(0, 3).map((m, idx) => ({
          id: m.id,
          name: (idx === 0 ? 'Basic' : idx === 1 ? 'Standard' : 'Pro') as 'Basic' | 'Standard' | 'Pro',
          priceInr: Number(m.amount) || basePrice * (idx + 1),
          deliveryDays: 5 + idx * 4,
          revisions: idx + 1,
          summary: m.description || m.title,
          deliverables: [m.title],
        }))
      : [
          {
            id: `${svc.id}-basic`,
            name: 'Basic' as const,
            priceInr: basePrice,
            deliveryDays: 5,
            revisions: 2,
            summary: 'Core milestone deliverable package',
            deliverables: ['Primary deliverable & source repository'],
          },
        ];

  return {
    id: svc.id,
    kind: 'service',
    title: svc.title,
    category: 'Web development',
    startingPriceInr: basePrice,
    deliveryDays: packages[0].deliveryDays,
    deliveryMode: 'Remote',
    location: svc.freelancer?.city ? `${svc.freelancer.city} (Remote)` : 'India (Remote)',
    images: ['/images/service-workspace.jpg'],
    summary: svc.description,
    deliverableProofs:
      milestones.length > 0
        ? milestones.map((m) => m.title)
        : ['Milestone deliverable approval & source handoff'],
    packages,
    freelancerId: svc.freelancerId,
    freelancerName: svc.freelancer?.name || 'SellKaro Freelancer',
    freelancerCredentialId:
      svc.freelancer?.credentialId || `SK-ID-${svc.freelancerId.slice(-4).toUpperCase()}`,
    freelancerCredentialStatus: mapCredStatus(svc.freelancer?.credentialStatus),
    verificationScopeNote:
      'Freelancer identity credential verified via IdentityRegistry. Scope deliverables are tracked in TransactionRegistry milestones.',
    createdAt: svc.createdAt,
    isDemo: false,
  };
}

let customProducts: ProductListing[] = [];
let customServices: ServiceListing[] = [];

export const listingService = {
  async getAllListings(options?: { mine?: boolean }): Promise<MarketplaceListing[]> {
    if (isLiveApiConfigured()) {
      try {
        const params = new URLSearchParams({ type: 'PRODUCT', limit: '50' });
        if (options?.mine) params.set('mine', 'true');
        const [prodData, svcData] = await Promise.all([
          apiRequest<{ items: BackendListingDto[] }>(`/api/listings?${params.toString()}`),
          apiRequest<{ items: BackendServiceDto[] }>(
            `/api/services?limit=25${options?.mine ? '&mine=true' : ''}`
          ).catch(() => ({ items: [] })),
        ]);
        const mappedProducts = prodData.items.map(mapBackendListing);
        const mappedServices = (svcData.items || []).map(mapBackendService);
        if (options?.mine) {
          return [...mappedProducts, ...mappedServices];
        }
        const mergedServices = [
          ...mappedServices,
          ...DEMO_SERVICES.filter(
            (ds) => !mappedServices.some((ms) => ms.id === ds.id || ms.title === ds.title)
          ),
        ];
        return [...mappedProducts, ...mergedServices];
      } catch {
        // Fallback when backend unavailable
      }
    }
    return [...customProducts, ...DEMO_PRODUCTS, ...customServices, ...DEMO_SERVICES];
  },

  async searchListings(filters: SearchFilters): Promise<MarketplaceListing[]> {
    const all = await this.getAllListings();
    const q = filters.query.trim().toLowerCase();

    const filtered = all.filter((item) => {
      if (filters.kind !== 'all' && item.kind !== filters.kind) return false;
      if (
        filters.category &&
        filters.category !== 'All' &&
        item.category.toLowerCase() !== filters.category.toLowerCase()
      ) {
        return false;
      }
      if (filters.credentialOnly) {
        const cred =
          item.kind === 'product' ? item.sellerCredentialStatus : item.freelancerCredentialStatus;
        if (cred !== 'Active') return false;
      }
      const price = item.kind === 'product' ? item.priceInr : item.startingPriceInr;
      if (filters.maxPriceInr && price > filters.maxPriceInr) return false;

      if (item.kind === 'product') {
        if (filters.condition && filters.condition !== 'All' && item.condition !== filters.condition) {
          return false;
        }
        if (filters.reportFilter === 'report-active' && item.reportStatus !== 'Active') {
          return false;
        }
        if (filters.reportFilter === 'human-review' && item.reportStatus !== 'Human Review') {
          return false;
        }
      }

      if (q) {
        const extra =
          item.kind === 'product'
            ? `${item.brand} ${item.model} ${item.variant}`
            : item.summary;
        const hay = `${item.title} ${item.category} ${item.location} ${extra}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      const priceA = a.kind === 'product' ? a.priceInr : a.startingPriceInr;
      const priceB = b.kind === 'product' ? b.priceInr : b.startingPriceInr;
      if (filters.sortBy === 'price-asc') return priceA - priceB;
      if (filters.sortBy === 'price-desc') return priceB - priceA;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  },

  async getProductById(id: string): Promise<ProductListing | undefined> {
    if (isLiveApiConfigured()) {
      try {
        const data = await apiRequest<{ product: BackendListingDto }>(`/api/products/${id}`);
        return mapBackendListing(data.product);
      } catch {
        // fallback below
      }
    }
    return [...customProducts, ...DEMO_PRODUCTS].find((p) => p.id === id);
  },

  async getServiceById(id: string): Promise<ServiceListing | undefined> {
    if (isLiveApiConfigured()) {
      try {
        const data = await apiRequest<{ service: BackendServiceDto }>(`/api/services/${id}`);
        return mapBackendService(data.service);
      } catch {
        // fallback to demo services below
      }
    }
    return [...customServices, ...DEMO_SERVICES].find((s) => s.id === id);
  },

  async getListingsBySeller(sellerId: string): Promise<MarketplaceListing[]> {
    if (isLiveApiConfigured()) {
      try {
        const [prodData, svcData] = await Promise.all([
          apiRequest<{ items: BackendListingDto[] }>(
            `/api/listings?ownerId=${encodeURIComponent(sellerId)}&limit=50`
          ),
          apiRequest<{ items: BackendServiceDto[] }>(
            `/api/services?freelancerId=${encodeURIComponent(sellerId)}&limit=20`
          ).catch(() => ({ items: [] })),
        ]);
        return [
          ...prodData.items.map(mapBackendListing),
          ...(svcData.items || []).map(mapBackendService),
        ];
      } catch {
        // fallback below
      }
    }
    const all = await this.getAllListings();
    return all.filter((item) =>
      item.kind === 'product' ? item.sellerId === sellerId : item.freelancerId === sellerId
    );
  },

  async uploadEvidenceFiles(files: File[]) {
    if (isLiveApiConfigured()) {
      const formData = new FormData();
      files.forEach((file) => formData.append('files', file));
      const data = await apiUpload<{
        files: {
          id: string;
          name: string;
          url: string;
          mimeType: string;
          sizeBytes: number;
          capturedSource: string;
        }[];
      }>('/api/uploads', formData);
      return data.files.map((f) => ({
        ...f,
        previewUrl: resolveAssetUrl(f.url),
      }));
    }
    return files.map((file, idx) => ({
      id: `up-demo-${Date.now()}-${idx}`,
      name: file.name,
      url: URL.createObjectURL(file),
      previewUrl: URL.createObjectURL(file),
      mimeType: file.type,
      sizeBytes: file.size,
      capturedSource: 'Seller-uploaded photo',
    }));
  },

  async createProductListing(
    listing: ProductListing & { sellerChecklist?: { id: string; label: string; status: string; notes: string }[] }
  ): Promise<ProductListing> {
    if (isLiveApiConfigured()) {
      const data = await apiRequest<{ listing: BackendListingDto }>('/api/listings', {
        method: 'POST',
        body: JSON.stringify({
          title: listing.title,
          description:
            listing.description ||
            `${listing.brand} ${listing.model} (${listing.variant}) in ${listing.condition} condition.`,
          price: listing.priceInr,
          type: 'PRODUCT',
          status: 'ACTIVE',
          category: listing.category,
          location: listing.location,
          images: listing.images,
          condition: mapConditionToBackend(listing.condition),
          brand: listing.brand,
          model: listing.model,
          variant: listing.variant,
          batteryHealth: listing.batteryHealth,
          knownDefects: listing.knownDefects,
          accessories: listing.accessories,
          specs: listing.specs,
          sellerChecklist: listing.sellerChecklist,
        }),
      });
      return mapBackendListing(data.listing);
    }
    customProducts = [listing, ...customProducts];
    return listing;
  },

  async createServiceListing(listing: ServiceListing): Promise<ServiceListing> {
    if (isLiveApiConfigured()) {
      try {
        const data = await apiRequest<{ service: BackendServiceDto }>('/api/services', {
          method: 'POST',
          body: JSON.stringify({
            title: listing.title,
            description: listing.summary,
            price: listing.startingPriceInr,
            status: 'ACTIVE',
            milestones: listing.packages.map((p) => ({
              title: `${p.name}: ${p.deliverables[0] || p.summary}`,
              description: p.summary,
              amount: p.priceInr,
            })),
          }),
        });
        return mapBackendService(data.service);
      } catch {
        // fallback below
      }
    }
    customServices = [listing, ...customServices];
    return listing;
  },
};

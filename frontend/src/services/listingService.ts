import { DEMO_PRODUCTS, DEMO_SERVICES } from '../mocks/products';
import { MarketplaceListing, ProductListing, SearchFilters, ServiceListing } from '../types/product';
import { apiRequest, isLiveApiConfigured } from './apiClient';

let customProducts: ProductListing[] = [];
let customServices: ServiceListing[] = [];

export const listingService = {
  async getAllListings(): Promise<MarketplaceListing[]> {
    if (isLiveApiConfigured()) {
      return apiRequest<MarketplaceListing[]>('/api/listings');
    }
    return [...customProducts, ...DEMO_PRODUCTS, ...customServices, ...DEMO_SERVICES];
  },

  async searchListings(filters: SearchFilters): Promise<MarketplaceListing[]> {
    const all = await this.getAllListings();
    const q = filters.query.trim().toLowerCase();

    const filtered = all.filter((item) => {
      if (filters.kind !== 'all' && item.kind !== filters.kind) return false;
      if (filters.category && filters.category !== 'All' && item.category !== filters.category) {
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
        const hay = `${item.title} ${item.category} ${item.location}`.toLowerCase();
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
      return apiRequest<ProductListing>(`/api/products/${id}`);
    }
    return [...customProducts, ...DEMO_PRODUCTS].find((p) => p.id === id);
  },

  async getServiceById(id: string): Promise<ServiceListing | undefined> {
    if (isLiveApiConfigured()) {
      return apiRequest<ServiceListing>(`/api/services/${id}`);
    }
    return [...customServices, ...DEMO_SERVICES].find((s) => s.id === id);
  },

  async getListingsBySeller(sellerId: string): Promise<MarketplaceListing[]> {
    const all = await this.getAllListings();
    return all.filter((item) =>
      item.kind === 'product' ? item.sellerId === sellerId : item.freelancerId === sellerId
    );
  },

  async createProductListing(listing: ProductListing): Promise<ProductListing> {
    customProducts = [listing, ...customProducts];
    return listing;
  },

  async createServiceListing(listing: ServiceListing): Promise<ServiceListing> {
    customServices = [listing, ...customServices];
    return listing;
  },
};

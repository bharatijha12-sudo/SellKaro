import { DEMO_DISPUTES, DEMO_ORDERS } from '../mocks/reports';
import { DeliveryAddress } from '../types/auth';
import { DisputeRecord, Order, OrderStatus } from '../types/order';
import { apiRequest, isLiveApiConfigured } from './apiClient';

let ordersState: Order[] = [...DEMO_ORDERS];
let disputesState: DisputeRecord[] = [...DEMO_DISPUTES];

function formatOrderStatus(s: string): OrderStatus {
  switch (s) {
    case 'PLACED':
      return 'Placed (Demo)';
    case 'SELLER_CONFIRMED':
      return 'Seller Confirmed';
    case 'IN_TRANSIT':
      return 'In Transit / In Progress';
    case 'DELIVERED':
      return 'Delivered / Submitted';
    case 'COMPLETED':
      return 'Completed';
    case 'DISPUTED':
      return 'Disputed';
    default:
      return s as OrderStatus;
  }
}

function formatDisputeStatus(s: string): DisputeRecord['status'] {
  switch (s) {
    case 'OPEN':
      return 'Open — Awaiting Reviewer';
    case 'UNDER_HUMAN_REVIEW':
      return 'Under Human Review';
    case 'RESOLVED_REFUND':
      return 'Resolved — Refund Recommended (Demo)';
    case 'RESOLVED_UPHELD':
      return 'Resolved — Listing Upheld (Demo)';
    default:
      return s as DisputeRecord['status'];
  }
}

function mapBackendOrder(o: any): Order {
  return {
    orderId: o.orderCode || o.orderId,
    id: o.id,
    kind: o.kind === 'SERVICE' || o.kind === 'service' ? 'service' : 'product',
    listingId: o.listingId,
    listingTitle: o.listingTitle,
    packageName: o.packageName || undefined,
    buyerId: o.buyerId,
    sellerId: o.sellerId,
    sellerName: o.sellerName,
    amountInr: Number(o.amountInr ?? o.amount ?? 0),
    status: formatOrderStatus(o.status),
    createdAt: o.createdAt,
    inspectionWindowEndsAt: o.inspectionWindowEndsAt,
    deliveryAddress: o.deliveryAddress || undefined,
    deliveryOtpDemo: o.deliveryOtpDemo || undefined,
    deliveryConfirmedDemo: Boolean(o.deliveryConfirmed ?? o.deliveryConfirmedDemo),
    reportId: o.reportId || null,
    txHash: o.txHash || null,
    contractAddress: o.contractAddress || null,
    milestones: Array.isArray(o.milestones) ? o.milestones : [],
    isDemo: true,
  };
}

function mapBackendDispute(d: any): DisputeRecord {
  return {
    disputeId: d.disputeCode || d.disputeId,
    id: d.id,
    orderId: d.orderId,
    listingId: d.listingId,
    listingTitle: d.listingTitle,
    reportId: d.reportId || null,
    openedBy: d.openedByName || d.openedBy,
    reason: d.reason,
    explanation: d.explanation,
    evidenceItems: Array.isArray(d.evidenceItems) ? d.evidenceItems : [],
    status: formatDisputeStatus(d.status),
    reviewerNote: d.reviewerNote || '',
    disputeHash: d.disputeHash,
    txHash: d.txHash || null,
    resolutionTxHash: d.resolutionTxHash || null,
    registry: 'DisputeRegistry',
    createdAt: d.createdAt,
    isDemo: true,
  };
}

export const orderService = {
  async getOrders(scope?: 'buyer' | 'seller' | 'all'): Promise<Order[]> {
    if (isLiveApiConfigured()) {
      try {
        const q = scope ? `?scope=${scope}` : '';
        const data = await apiRequest<{ orders: any[] }>(`/api/orders${q}`);
        return data.orders.map(mapBackendOrder);
      } catch {
        // fallback when unauthenticated or offline
      }
    }
    return ordersState;
  },

  async getOrderById(orderId: string): Promise<Order | undefined> {
    if (isLiveApiConfigured()) {
      try {
        const data = await apiRequest<{ order: any }>(`/api/orders/${encodeURIComponent(orderId)}`);
        return mapBackendOrder(data.order);
      } catch {
        // fallback below
      }
    }
    return ordersState.find((o) => o.orderId === orderId);
  },

  async createOrder(payload: {
    listingId: string;
    deliveryAddress?: DeliveryAddress;
    packageName?: string;
    kind?: 'PRODUCT' | 'SERVICE';
  }): Promise<Order> {
    if (isLiveApiConfigured()) {
      const data = await apiRequest<{ order: any }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return mapBackendOrder(data.order);
    }
    throw new Error('Offline mode');
  },

  async placeDemoOrder(order: Order): Promise<Order> {
    if (isLiveApiConfigured()) {
      try {
        return await this.createOrder({
          listingId: order.listingId,
          deliveryAddress: order.deliveryAddress,
          packageName: order.packageName,
          kind: order.kind === 'service' ? 'SERVICE' : 'PRODUCT',
        });
      } catch {
        // fall through to demo state
      }
    }
    ordersState = [order, ...ordersState];
    return order;
  },

  async updateOrderStatus(orderId: string, status: 'SELLER_CONFIRMED' | 'IN_TRANSIT' | 'DELIVERED'): Promise<Order> {
    const data = await apiRequest<{ order: any }>(`/api/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return mapBackendOrder(data.order);
  },

  async confirmDeliveryOtpDemo(
    orderId: string,
    otp: string
  ): Promise<{ ok: boolean; order?: Order; message: string }> {
    if (isLiveApiConfigured()) {
      try {
        const data = await apiRequest<{ order: any }>(
          `/api/orders/${encodeURIComponent(orderId)}/confirm-delivery`,
          {
            method: 'POST',
            body: JSON.stringify({ otp }),
          }
        );
        return {
          ok: true,
          order: mapBackendOrder(data.order),
          message: 'Delivery handover confirmed and milestone recorded.',
        };
      } catch (err: any) {
        if (err?.code === 'VALIDATION_ERROR') {
          return { ok: false, message: err.message || 'OTP mismatch.' };
        }
      }
    }

    const target = ordersState.find((o) => o.orderId === orderId);
    if (!target) return { ok: false, message: 'Order not found.' };
    if (target.deliveryOtpDemo && otp.trim() !== target.deliveryOtpDemo) {
      return {
        ok: false,
        message: `OTP mismatch. Demo OTP for this order is ${target.deliveryOtpDemo}.`,
      };
    }
    const updated: Order = {
      ...target,
      status: 'Completed',
      deliveryConfirmedDemo: true,
      milestones: target.milestones.map((m) => ({
        ...m,
        completed: true,
        timestamp: m.completed ? m.timestamp : 'Confirmed (Demo)',
      })),
    };
    ordersState = ordersState.map((o) => (o.orderId === orderId ? updated : o));
    return { ok: true, order: updated, message: 'Delivery handover confirmed in DEMO sandbox.' };
  },

  async getDisputes(): Promise<DisputeRecord[]> {
    if (isLiveApiConfigured()) {
      try {
        const data = await apiRequest<{ disputes: any[] }>('/api/disputes');
        return data.disputes.map(mapBackendDispute);
      } catch {
        // fallback below
      }
    }
    return disputesState;
  },

  async submitDispute(dispute: DisputeRecord): Promise<DisputeRecord> {
    if (isLiveApiConfigured()) {
      try {
        const data = await apiRequest<{ dispute: any }>('/api/disputes', {
          method: 'POST',
          body: JSON.stringify({
            orderId: dispute.orderId,
            reason: dispute.reason,
            explanation: dispute.explanation,
            evidenceItems: dispute.evidenceItems,
          }),
        });
        return mapBackendDispute(data.dispute);
      } catch {
        // fall through
      }
    }
    disputesState = [dispute, ...disputesState];
    return dispute;
  },

  async updateDisputeStatus(
    disputeId: string,
    status: DisputeRecord['status'],
    reviewerNote: string
  ): Promise<DisputeRecord[]> {
    if (isLiveApiConfigured()) {
      try {
        const decision = String(status).toLowerCase().includes('refund') ? 'REFUND' : 'UPHELD';
        await apiRequest(`/api/admin/disputes/${encodeURIComponent(disputeId)}/resolve`, {
          method: 'PATCH',
          body: JSON.stringify({ decision, reviewerNote }),
        });
        return await this.getDisputes();
      } catch {
        // fall through
      }
    }
    disputesState = disputesState.map((d) =>
      d.disputeId === disputeId ? { ...d, status, reviewerNote } : d
    );
    return disputesState;
  },

  // Wishlist & Addresses APIs
  async getWishlist(): Promise<string[]> {
    if (isLiveApiConfigured()) {
      const data = await apiRequest<{ listingIds: string[] }>('/api/wishlist');
      return data.listingIds;
    }
    return [];
  },

  async addWishlist(listingId: string) {
    if (isLiveApiConfigured()) {
      await apiRequest('/api/wishlist', {
        method: 'POST',
        body: JSON.stringify({ listingId }),
      });
    }
  },

  async removeWishlist(listingId: string) {
    if (isLiveApiConfigured()) {
      await apiRequest(`/api/wishlist/${encodeURIComponent(listingId)}`, {
        method: 'DELETE',
      });
    }
  },

  async getAddresses(): Promise<DeliveryAddress[]> {
    if (isLiveApiConfigured()) {
      const data = await apiRequest<{ addresses: DeliveryAddress[] }>('/api/addresses');
      return data.addresses;
    }
    return [];
  },

  async saveAddress(addr: Omit<DeliveryAddress, 'id' | 'serviceable'>): Promise<DeliveryAddress> {
    if (isLiveApiConfigured()) {
      const data = await apiRequest<{ address: DeliveryAddress }>('/api/addresses', {
        method: 'POST',
        body: JSON.stringify(addr),
      });
      return data.address;
    }
    return { ...addr, id: `addr-${Date.now()}`, serviceable: true };
  },

  async deleteAddress(id: string) {
    if (isLiveApiConfigured()) {
      await apiRequest(`/api/addresses/${encodeURIComponent(id)}`, { method: 'DELETE' });
    }
  },
};

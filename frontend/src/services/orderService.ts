import { DEMO_DISPUTES, DEMO_ORDERS } from '../mocks/reports';
import { DisputeRecord, Order } from '../types/order';
import { apiRequest, isLiveApiConfigured } from './apiClient';

let ordersState: Order[] = [...DEMO_ORDERS];
let disputesState: DisputeRecord[] = [...DEMO_DISPUTES];

export const orderService = {
  async getOrders(): Promise<Order[]> {
    if (isLiveApiConfigured()) {
      return apiRequest<Order[]>('/api/orders');
    }
    return ordersState;
  },

  async getOrderById(orderId: string): Promise<Order | undefined> {
    const all = await this.getOrders();
    return all.find((o) => o.orderId === orderId);
  },

  async placeDemoOrder(order: Order): Promise<Order> {
    ordersState = [order, ...ordersState];
    return order;
  },

  async confirmDeliveryOtpDemo(orderId: string, otp: string): Promise<{ ok: boolean; order?: Order; message: string }> {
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
    return disputesState;
  },

  async submitDispute(dispute: DisputeRecord): Promise<DisputeRecord> {
    disputesState = [dispute, ...disputesState];
    return dispute;
  },

  async updateDisputeStatus(
    disputeId: string,
    status: DisputeRecord['status'],
    reviewerNote: string
  ): Promise<DisputeRecord[]> {
    disputesState = disputesState.map((d) =>
      d.disputeId === disputeId ? { ...d, status, reviewerNote } : d
    );
    return disputesState;
  },
};

import { DeliveryAddress } from './auth';
import { MarketplaceKind } from './product';

export type OrderStatus =
  | 'Placed (Demo)'
  | 'Seller Confirmed'
  | 'In Transit / In Progress'
  | 'Delivered / Submitted'
  | 'Completed'
  | 'Disputed';

export interface OrderMilestone {
  id: string;
  title: string;
  timestamp: string;
  registryEvent: string;
  completed: boolean;
}

export interface Order {
  orderId: string;
  kind: MarketplaceKind;
  listingId: string;
  listingTitle: string;
  packageName?: string;
  buyerId: string;
  sellerId: string;
  sellerName: string;
  amountInr: number;
  status: OrderStatus;
  createdAt: string;
  inspectionWindowEndsAt: string;
  deliveryAddress?: DeliveryAddress;
  deliveryOtpDemo?: string;
  deliveryConfirmedDemo: boolean;
  reportId: string | null;
  milestones: OrderMilestone[];
  isDemo: boolean;
}

export type DisputeStatus =
  | 'Open — Awaiting Reviewer'
  | 'Under Human Review'
  | 'Resolved — Refund Recommended (Demo)'
  | 'Resolved — Listing Upheld (Demo)';

export interface DisputeRecord {
  disputeId: string;
  orderId: string;
  listingId: string;
  listingTitle: string;
  reportId: string | null;
  openedBy: string;
  reason: string;
  explanation: string;
  evidenceItems: string[];
  status: DisputeStatus;
  reviewerNote: string;
  disputeHash: string;
  registry: 'DisputeRegistry';
  createdAt: string;
  isDemo: boolean;
}

export interface AdminFlagItem {
  id: string;
  targetType: 'Listing' | 'AI QuickCheck' | 'Account KYC (Demo)';
  targetId: string;
  title: string;
  reason: string;
  severity: 'High' | 'Medium';
  status: 'Pending Human Review' | 'Approved' | 'Flagged' | 'Revoked';
  submittedAt: string;
  isDemo: boolean;
}

import { DeliveryAddress } from './auth';
import { MarketplaceKind } from './product';

export type OrderStatus =
  | 'PLACED'
  | 'SELLER_CONFIRMED'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'DISPUTED'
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
  id?: string;
  kind: MarketplaceKind | 'PRODUCT' | 'SERVICE';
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
  deliveryConfirmed?: boolean;
  reportId: string | null;
  txHash?: string | null;
  contractAddress?: string | null;
  milestones: OrderMilestone[];
  isDemo: boolean;
}

export type DisputeStatus =
  | 'OPEN'
  | 'UNDER_HUMAN_REVIEW'
  | 'RESOLVED_REFUND'
  | 'RESOLVED_UPHELD'
  | 'Open — Awaiting Reviewer'
  | 'Under Human Review'
  | 'Resolved — Refund Recommended (Demo)'
  | 'Resolved — Listing Upheld (Demo)';

export interface DisputeRecord {
  disputeId: string;
  disputeCode?: string;
  id?: string;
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
  txHash?: string | null;
  resolutionTxHash?: string | null;
  registry: 'DisputeRegistry';
  createdAt: string;
  isDemo: boolean;
}

export interface AdminFlagItem {
  id: string;
  targetType: 'Listing' | 'AI QuickCheck' | 'Account KYC (Demo)' | string;
  targetId: string;
  title: string;
  reason: string;
  severity: 'High' | 'Medium' | string;
  status: 'Pending Human Review' | 'Approved' | 'Flagged' | 'Revoked' | string;
  submittedAt: string;
  isDemo: boolean;
}

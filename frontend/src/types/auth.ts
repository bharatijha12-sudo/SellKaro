export type UserRole = 'buyer' | 'seller' | 'freelancer' | 'admin';

export type CredentialStatus = 'Active' | 'Pending' | 'Revoked' | 'Unverified';

export interface IdentityCredential {
  credentialId: string;
  issuer: string;
  status: CredentialStatus;
  issuedAt: string;
  expiresAt: string;
  onChainCommitment: string;
  txHash?: string | null;
  registry: 'IdentityRegistry';
  isDemo: boolean;
}

export interface DeliveryAddress {
  id: string;
  label: string;
  recipientName: string;
  line1: string;
  city: string;
  state: string;
  pinCode: string;
  lat: number;
  lng: number;
  serviceable: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  phone?: string | null;
  handle: string;
  role: UserRole;
  accountTrack?: 'BUYER' | 'SELLER' | 'ADMIN';
  city: string;
  bio: string;
  mobileVerifiedDemo: boolean;
  emailVerifiedDemo: boolean;
  kycStatusDemo: 'Verified (Demo)' | 'Pending Review (Demo)' | 'Not Submitted' | 'Rejected (Demo)';
  credential: IdentityCredential;
  reliabilityNote: string;
  completedDeliveriesDemo: number;
  failedDeliveriesDemo: number;
  specialties: string[];
}

export interface AuthSession {
  user: UserProfile;
  token?: string;
  tokenType: 'JWT_BEARER' | 'DEMO_SESSION';
  expiresAt: string;
}

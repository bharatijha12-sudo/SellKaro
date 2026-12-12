export type ReportStatus = 'Active' | 'Human Review' | 'Superseded' | 'Revoked';

export type EvidenceSourceType =
  | 'seller-declared'
  | 'seller-tested'
  | 'ai-observation'
  | 'professional-inspection';

export interface ChecklistItem {
  id: string;
  label: string;
  status: 'Pass' | 'Issue Noted' | 'Not Checked';
  notes: string;
}

export interface AiObservationItem {
  id: string;
  area: string;
  observation: string;
  confidenceLabel: 'High Confidence' | 'Uncertain — Needs Human Review';
  mismatchFlagged: boolean;
  confidenceScore?: number;
}

export interface ConditionReport {
  reportId: string;
  version: string;
  listingId: string;
  listingTitle: string;
  sellerId?: string;
  sellerCredentialId: string;
  issuer: string;
  createdAt: string;
  status: ReportStatus;
  evidencePhotos: {
    id: string;
    label: string;
    url: string;
    capturedSource: string;
  }[];
  sellerDeclared: {
    condition: string;
    knownDefects: string[];
    accessories: string[];
    summary: string;
  };
  sellerTested: {
    disclaimer: string;
    checklist: ChecklistItem[];
  };
  aiObservation: {
    disclaimer: string;
    ocrExtracted: Record<string, string>;
    findings: AiObservationItem[];
    requiresHumanReview: boolean;
    reviewReasons?: string[];
    mediaQuality?: {
      evidenceId?: string;
      passed?: boolean;
      blurScore?: number;
      brightness?: number;
      glareRatio?: number;
      isDuplicate?: boolean;
      warnings?: string[];
    }[];
    providerMetadata?: {
      providerName?: string;
      modelId?: string;
      usedFallback?: boolean;
      analysisTimestamp?: string;
    };
  };
  professionalInspection: {
    performed: boolean;
    inspectorNote: string;
  };
  unverifiedItems: string[];
  blockchainProof: {
    registry: 'ProductRegistry';
    reportHash: string;
    computedHash?: string;
    txReference: string;
    txHash?: string | null;
    contractAddress?: string | null;
    network?: string;
    anchoredAt: string;
    integrityMatchesDemo?: boolean;
    onChainAnchored?: boolean;
    limitationNote: string;
  };
  isDemo: boolean;
}

export interface VerificationResult {
  reportId: string;
  listingId: string;
  listingTitle: string;
  version: string;
  status: ReportStatus | 'Not Found';
  issuer: string;
  sellerCredentialId: string;
  sellerCredentialStatus: 'Active' | 'Pending' | 'Revoked' | 'Unverified';
  registeredHash: string;
  computedHash: string;
  hashMatches: boolean;
  localHashMatches?: boolean;
  onChainVerified?: boolean;
  onChainAvailable?: boolean;
  contractAddress?: string | null;
  txHash?: string | null;
  network?: string;
  chainId?: number;
  anchoredAt: string | null;
  explanation: string;
  isDemo: boolean;
}

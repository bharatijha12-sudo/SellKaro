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
}

export interface ConditionReport {
  reportId: string;
  version: string;
  listingId: string;
  listingTitle: string;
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
  };
  professionalInspection: {
    performed: boolean;
    inspectorNote: string;
  };
  unverifiedItems: string[];
  blockchainProof: {
    registry: 'ProductRegistry';
    reportHash: string;
    txReference: string;
    anchoredAt: string;
    integrityMatchesDemo: boolean;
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
  anchoredAt: string;
  explanation: string;
  isDemo: boolean;
}

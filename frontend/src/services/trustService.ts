import { DEMO_ADMIN_FLAGS, DEMO_REPORTS, DEMO_VERIFICATION_RESULTS } from '../mocks/reports';
import { AdminFlagItem } from '../types/order';
import { ChecklistItem, ConditionReport, VerificationResult } from '../types/report';
import { apiRequest, isLiveApiConfigured, resolveAssetUrl } from './apiClient';

let adminFlagsState: AdminFlagItem[] = [...DEMO_ADMIN_FLAGS];

function normalizeReport(r: ConditionReport): ConditionReport {
  return {
    ...r,
    evidencePhotos: (r.evidencePhotos || []).map((p) => ({
      ...p,
      url: resolveAssetUrl(p.url),
    })),
  };
}

export const trustService = {
  async runQuickCheck(payload: {
    listingId?: string;
    category: string;
    brand: string;
    model: string;
    variant?: string;
    condition: string;
    knownDefects: string[];
    accessories: string[];
    summary: string;
    checklist: ChecklistItem[];
    evidencePhotos: { id: string; label: string; url: string; capturedSource: string }[];
  }): Promise<{ report: ConditionReport; blockchain?: any }> {
    const data = await apiRequest<{ report: ConditionReport; blockchain: any }>(
      '/api/quickcheck/analyze',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return { report: normalizeReport(data.report), blockchain: data.blockchain };
  },

  async getReportById(reportId: string): Promise<ConditionReport | undefined> {
    if (isLiveApiConfigured()) {
      try {
        const data = await apiRequest<{ report: ConditionReport }>(
          `/api/reports/${encodeURIComponent(reportId)}`
        );
        return normalizeReport(data.report);
      } catch {
        // fallback to demo report
      }
    }
    return DEMO_REPORTS.find((r) => r.reportId === reportId || r.listingId === reportId);
  },

  async getAllReports(): Promise<ConditionReport[]> {
    if (isLiveApiConfigured()) {
      try {
        const data = await apiRequest<{ reports: ConditionReport[] }>('/api/reports');
        return data.reports.map(normalizeReport);
      } catch {
        // fallback below
      }
    }
    return DEMO_REPORTS;
  },

  async verifyReportReference(refId: string): Promise<VerificationResult> {
    if (isLiveApiConfigured()) {
      try {
        const data = await apiRequest<{ verification: VerificationResult }>(
          `/api/verify/${encodeURIComponent(refId)}`
        );
        return data.verification;
      } catch {
        // fallback below
      }
    }
    const clean = refId.trim().toUpperCase();
    const match = DEMO_VERIFICATION_RESULTS[clean];
    if (match) return match;
    return {
      reportId: refId || 'UNKNOWN',
      listingId: 'N/A',
      listingTitle: 'Reference not found in ProductRegistry (Demo)',
      version: '—',
      status: 'Not Found',
      issuer: '—',
      sellerCredentialId: '—',
      sellerCredentialStatus: 'Unverified',
      registeredHash: '—',
      computedHash: '—',
      hashMatches: false,
      anchoredAt: '—',
      explanation: 'No matching report or credential record exists in the demo registry for this ID.',
      isDemo: true,
    };
  },

  async getBlockchainStatus() {
    if (isLiveApiConfigured()) {
      try {
        return await apiRequest<{
          connected: boolean;
          network: string;
          chainId: number;
          blockNumber?: number;
          contracts: Record<string, string>;
          reason?: string;
        }>('/api/blockchain/status');
      } catch {
        // fallback
      }
    }
    return {
      connected: false,
      network: 'Hardhat Localhost (Offline)',
      chainId: 31337,
      contracts: {},
      reason: 'Backend or Hardhat RPC offline',
    };
  },

  async getAdminOverview() {
    return apiRequest<{
      flags: AdminFlagItem[];
      reports: any[];
      users: any[];
      disputes: any[];
      flaggedListings: any[];
      allListingsCount: number;
      blockchain: any;
    }>('/api/admin/overview');
  },

  async reviewReport(reportId: string, decision: 'APPROVE' | 'REVOKE', note?: string) {
    return apiRequest(`/api/admin/reports/${encodeURIComponent(reportId)}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ decision, note }),
    });
  },

  async reviewKyc(userIdOrCred: string, decision: 'APPROVE' | 'REVOKE', reason?: string) {
    return apiRequest(`/api/admin/kyc/${encodeURIComponent(userIdOrCred)}`, {
      method: 'PATCH',
      body: JSON.stringify({ decision, reason }),
    });
  },

  async moderateListingFlag(listingId: string, flagged: boolean, reason?: string) {
    return apiRequest(`/api/admin/listings/${encodeURIComponent(listingId)}/flag`, {
      method: 'PATCH',
      body: JSON.stringify({ flagged, reason }),
    });
  },

  async getAdminFlags(): Promise<AdminFlagItem[]> {
    if (isLiveApiConfigured()) {
      try {
        const overview = await this.getAdminOverview();
        return overview.flags;
      } catch {
        // fallback
      }
    }
    return adminFlagsState;
  },

  async updateAdminFlagStatus(
    id: string,
    status: AdminFlagItem['status']
  ): Promise<AdminFlagItem[]> {
    adminFlagsState = adminFlagsState.map((item) =>
      item.id === id ? { ...item, status } : item
    );
    return adminFlagsState;
  },
};

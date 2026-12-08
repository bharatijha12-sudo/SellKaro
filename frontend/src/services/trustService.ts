import { DEMO_ADMIN_FLAGS, DEMO_REPORTS, DEMO_VERIFICATION_RESULTS } from '../mocks/reports';
import { AdminFlagItem } from '../types/order';
import { ConditionReport, VerificationResult } from '../types/report';
import { apiRequest, isLiveApiConfigured } from './apiClient';

let adminFlagsState: AdminFlagItem[] = [...DEMO_ADMIN_FLAGS];

export const trustService = {
  async getReportById(reportId: string): Promise<ConditionReport | undefined> {
    if (isLiveApiConfigured()) {
      return apiRequest<ConditionReport>(`/api/reports/${reportId}`);
    }
    return DEMO_REPORTS.find((r) => r.reportId === reportId);
  },

  async getAllReports(): Promise<ConditionReport[]> {
    return DEMO_REPORTS;
  },

  async verifyReportReference(refId: string): Promise<VerificationResult> {
    if (isLiveApiConfigured()) {
      return apiRequest<VerificationResult>(`/api/verify/${refId}`);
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

  async getAdminFlags(): Promise<AdminFlagItem[]> {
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

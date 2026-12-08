import { DEMO_USERS } from '../mocks/users';
import { AuthSession, UserProfile, UserRole } from '../types/auth';
import { apiRequest, isLiveApiConfigured } from './apiClient';

export const authService = {
  async signInDemo(role: UserRole, emailOrMobile?: string): Promise<AuthSession> {
    if (isLiveApiConfigured()) {
      return apiRequest<AuthSession>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ role, emailOrMobile }),
      });
    }
    const matched = DEMO_USERS.find((u) => u.role === role) ?? DEMO_USERS[0];
    return {
      user: matched,
      tokenType: 'DEMO_SESSION',
      expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    };
  },

  async registerDemo(payload: {
    name: string;
    city: string;
    role: UserRole;
    otpVerifiedDemo: boolean;
  }): Promise<AuthSession> {
    if (isLiveApiConfigured()) {
      return apiRequest<AuthSession>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    const newUser: UserProfile = {
      id: `usr-demo-${Date.now()}`,
      name: payload.name,
      handle: `@${payload.name.toLowerCase().replace(/\s+/g, '.')}`,
      role: payload.role,
      city: payload.city || 'Bengaluru',
      bio: 'Newly registered SellKaro demo account.',
      mobileVerifiedDemo: payload.otpVerifiedDemo,
      emailVerifiedDemo: payload.otpVerifiedDemo,
      kycStatusDemo: 'Pending Review (Demo)',
      credential: {
        credentialId: `SK-ID-${Math.floor(3000 + Math.random() * 6000)}`,
        issuer: 'SellKaro Identity Service (Demo)',
        status: 'Pending',
        issuedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 365 * 86400_000).toISOString(),
        onChainCommitment: '0x0000demo0000pending0000commitment',
        registry: 'IdentityRegistry',
        isDemo: true,
      },
      reliabilityNote: 'Demo account; credential pending admin review.',
      completedDeliveriesDemo: 0,
      failedDeliveriesDemo: 0,
      specialties: payload.role === 'seller' ? ['Second-Hand Products', 'Online Services'] : ['Buyer'],
    };
    return {
      user: newUser,
      tokenType: 'DEMO_SESSION',
      expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    };
  },

  getUserById(userId: string): UserProfile | undefined {
    return DEMO_USERS.find((u) => u.id === userId);
  },
};

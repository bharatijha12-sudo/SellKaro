import { DEMO_ACCOUNTS } from '../config/constants';
import { DEMO_USERS } from '../mocks/users';
import { AuthSession, CredentialStatus, UserProfile, UserRole } from '../types/auth';
import { apiRequest, isLiveApiConfigured, setAuthToken } from './apiClient';

interface BackendUserDto {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: 'USER' | 'ADMIN';
  accountTrack?: 'BUYER' | 'SELLER' | 'ADMIN';
  handle?: string | null;
  city?: string | null;
  bio?: string | null;
  mobileVerified?: boolean;
  emailVerified?: boolean;
  kycStatus?: string;
  credentialId?: string | null;
  credentialStatus?: string;
  credentialCommitment?: string | null;
  credentialTxHash?: string | null;
  specialties?: string[] | null;
  createdAt?: string;
}

const ROLE_PREF_PREFIX = 'sellkaro_role_pref_';

export function saveUserRolePreference(userIdOrEmail: string, role: UserRole): void {
  try {
    localStorage.setItem(`${ROLE_PREF_PREFIX}${userIdOrEmail.toLowerCase()}`, role);
  } catch {
    // ignore storage errors
  }
}

export function getUserRolePreference(userIdOrEmail?: string): UserRole | null {
  if (!userIdOrEmail) return null;
  try {
    const val = localStorage.getItem(`${ROLE_PREF_PREFIX}${userIdOrEmail.toLowerCase()}`);
    if (val === 'buyer' || val === 'seller' || val === 'freelancer' || val === 'admin') {
      return val;
    }
  } catch {
    // ignore
  }
  return null;
}

function mapCredentialStatus(val?: string): CredentialStatus {
  switch ((val || '').toUpperCase()) {
    case 'ACTIVE':
      return 'Active';
    case 'PENDING':
      return 'Pending';
    case 'REVOKED':
      return 'Revoked';
    default:
      return 'Unverified';
  }
}

function mapKycStatus(val?: string): UserProfile['kycStatusDemo'] {
  switch ((val || '').toUpperCase()) {
    case 'VERIFIED':
      return 'Verified (Demo)';
    case 'PENDING':
      return 'Pending Review (Demo)';
    case 'REJECTED':
      return 'Rejected (Demo)';
    default:
      return 'Not Submitted';
  }
}

export function mapBackendUser(u: BackendUserDto): UserProfile {
  const savedPref = getUserRolePreference(u.id) || getUserRolePreference(u.email);
  const bioSignalsFreelancer =
    typeof u.bio === 'string' && u.bio.toLowerCase().includes('[freelancer]');

  let role: UserRole = 'buyer';
  if (u.role === 'ADMIN') {
    role = 'admin';
  } else if (savedPref === 'freelancer' || (u.accountTrack === 'SELLER' && bioSignalsFreelancer)) {
    role = 'freelancer';
  } else if (u.accountTrack === 'SELLER') {
    role = 'seller';
  } else {
    role = 'buyer';
  }

  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    handle: u.handle || `@${u.name.toLowerCase().replace(/\s+/g, '.')}`,
    role,
    accountTrack: u.accountTrack || (role === 'admin' ? 'ADMIN' : role === 'buyer' ? 'BUYER' : 'SELLER'),
    city: u.city || 'Bengaluru',
    bio: u.bio || 'SellKaro verified marketplace participant.',
    mobileVerifiedDemo: Boolean(u.mobileVerified),
    emailVerifiedDemo: Boolean(u.emailVerified),
    kycStatusDemo: mapKycStatus(u.kycStatus),
    credential: {
      credentialId: u.credentialId || `SK-ID-${u.id.slice(-4).toUpperCase()}`,
      issuer: 'SellKaro Identity Service',
      status: mapCredentialStatus(u.credentialStatus),
      issuedAt: u.createdAt || new Date().toISOString(),
      expiresAt: new Date(Date.now() + 365 * 86400_000).toISOString(),
      onChainCommitment: u.credentialCommitment || '0x0000000000000000000000000000000000000000',
      txHash: u.credentialTxHash || null,
      registry: 'IdentityRegistry',
      isDemo: true,
    },
    reliabilityNote:
      'Identity credential is independent of product condition reports. A verified seller’s device still requires its own Condition Report.',
    completedDeliveriesDemo: 0,
    failedDeliveriesDemo: 0,
    specialties: Array.isArray(u.specialties) ? u.specialties : ['Electronics'],
  };
}

export const authService = {
  async loginWithCredentials(email: string, password: string): Promise<AuthSession> {
    if (isLiveApiConfigured()) {
      const data = await apiRequest<{ user: BackendUserDto; token: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(data.token);
      return {
        user: mapBackendUser(data.user),
        token: data.token,
        tokenType: 'JWT_BEARER',
        expiresAt: new Date(Date.now() + 7 * 86400_000).toISOString(),
      };
    }

    const demoMatch = DEMO_ACCOUNTS.find((a) => a.email === email.toLowerCase());
    const user =
      DEMO_USERS.find((u) => u.role === (demoMatch?.role ?? 'buyer')) ?? DEMO_USERS[0];
    return {
      user,
      tokenType: 'DEMO_SESSION',
      expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    };
  },

  async signInDemo(role: UserRole): Promise<AuthSession> {
    const mappedBackendRole = role === 'freelancer' ? 'seller' : role;
    if (isLiveApiConfigured()) {
      const preset = DEMO_ACCOUNTS.find((a) => a.role === mappedBackendRole) ?? DEMO_ACCOUNTS[0];
      try {
        const res = await this.loginWithCredentials(preset.email, preset.password);
        if (role === 'freelancer') {
          saveUserRolePreference(res.user.id, 'freelancer');
          res.user = { ...res.user, role: 'freelancer' };
        } else {
          saveUserRolePreference(res.user.id, role);
        }
        return res;
      } catch {
        // Fallback to local demo user if backend offline
      }
    }
    const matched = DEMO_USERS.find((u) => u.role === mappedBackendRole) ?? DEMO_USERS[0];
    return {
      user: { ...matched, role },
      tokenType: 'DEMO_SESSION',
      expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    };
  },

  async registerAccount(payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    city: string;
    role: UserRole;
    otpVerifiedDemo: boolean;
    bio?: string;
    specialties?: string[];
  }): Promise<AuthSession> {
    // Public registration never permits Admin role
    const safeRole: UserRole = payload.role === 'admin' ? 'buyer' : payload.role;
    const accountTrack = safeRole === 'buyer' ? 'BUYER' : 'SELLER';

    if (isLiveApiConfigured()) {
      const data = await apiRequest<{ user: BackendUserDto; token: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: payload.name,
          email: payload.email,
          password: payload.password,
          phone: payload.phone,
          city: payload.city,
          accountTrack,
          otpVerifiedDemo: payload.otpVerifiedDemo,
        }),
      });
      setAuthToken(data.token);
      saveUserRolePreference(data.user.id, safeRole);
      saveUserRolePreference(data.user.email, safeRole);

      if (payload.bio) {
        const bioWithTag =
          safeRole === 'freelancer' && !payload.bio.includes('[Freelancer]')
            ? `[Freelancer] ${payload.bio}`
            : payload.bio;
        await apiRequest('/api/auth/profile', {
          method: 'PATCH',
          body: JSON.stringify({ bio: bioWithTag }),
        }).catch(() => {});
        data.user.bio = bioWithTag;
      }

      const mapped = mapBackendUser(data.user);
      mapped.role = safeRole;
      if (payload.specialties?.length) mapped.specialties = payload.specialties;
      return {
        user: mapped,
        token: data.token,
        tokenType: 'JWT_BEARER',
        expiresAt: new Date(Date.now() + 7 * 86400_000).toISOString(),
      };
    }

    return this.registerDemo(payload);
  },

  async registerDemo(payload: {
    name: string;
    city: string;
    role: UserRole;
    otpVerifiedDemo: boolean;
    bio?: string;
    specialties?: string[];
  }): Promise<AuthSession> {
    const safeRole: UserRole = payload.role === 'admin' ? 'buyer' : payload.role;
    const newUser: UserProfile = {
      id: `usr-demo-${Date.now()}`,
      name: payload.name,
      handle: `@${payload.name.toLowerCase().replace(/\s+/g, '.')}`,
      role: safeRole,
      city: payload.city || 'Bengaluru',
      bio: payload.bio || 'Newly registered SellKaro member.',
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
      reliabilityNote: 'Credential pending admin review.',
      completedDeliveriesDemo: 0,
      failedDeliveriesDemo: 0,
      specialties:
        payload.specialties ||
        (safeRole === 'freelancer'
          ? ['Web development', 'UI/UX design']
          : safeRole === 'seller'
          ? ['Used Electronics']
          : ['Verified Buyer']),
    };
    return {
      user: newUser,
      tokenType: 'DEMO_SESSION',
      expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    };
  },

  async getCurrentSessionUser(): Promise<UserProfile | null> {
    if (!isLiveApiConfigured()) return null;
    try {
      const data = await apiRequest<{ user: BackendUserDto }>('/api/auth/me');
      return mapBackendUser(data.user);
    } catch {
      setAuthToken(null);
      return null;
    }
  },

  async sendOtp(contact: string, channel: 'mobile' | 'email' = 'mobile') {
    if (isLiveApiConfigured()) {
      return apiRequest<{ sent: boolean; demoCode: string; message: string }>('/api/auth/otp/send', {
        method: 'POST',
        body: JSON.stringify({ contact, channel }),
      });
    }
    return {
      sent: true,
      demoCode: '4829',
      message: 'DEMO OTP simulated (4829 / 123456). No real SMS sent.',
    };
  },

  async verifyOtp(otp: string, channel: 'mobile' | 'email' = 'mobile') {
    if (isLiveApiConfigured()) {
      const data = await apiRequest<{ verified: boolean; user?: BackendUserDto }>(
        '/api/auth/otp/verify',
        {
          method: 'POST',
          body: JSON.stringify({ otp, channel }),
        }
      );
      return {
        verified: data.verified,
        user: data.user ? mapBackendUser(data.user) : undefined,
      };
    }
    return { verified: otp.trim() === '4829' || otp.trim() === '123456' };
  },

  async updateProfile(payload: {
    name?: string;
    city?: string;
    bio?: string;
    phone?: string;
    accountTrack?: 'BUYER' | 'SELLER';
  }): Promise<UserProfile> {
    const data = await apiRequest<{ user: BackendUserDto }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return mapBackendUser(data.user);
  },

  async submitKyc(payload: { docType: string; docRefLast4: string; city?: string }) {
    const data = await apiRequest<{ user: BackendUserDto; onChainTxHash?: string | null }>(
      '/api/auth/kyc',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return {
      user: mapBackendUser(data.user),
      onChainTxHash: data.onChainTxHash,
    };
  },

  async getSellerProfile(sellerId: string): Promise<{ seller: UserProfile; completedOrders: number } | undefined> {
    if (isLiveApiConfigured()) {
      try {
        const data = await apiRequest<{ seller: BackendUserDto; completedOrders: number }>(
          `/api/sellers/${sellerId}`
        );
        const mapped = mapBackendUser(data.seller);
        mapped.completedDeliveriesDemo = data.completedOrders ?? 0;
        return { seller: mapped, completedOrders: data.completedOrders ?? 0 };
      } catch {
        // fallback below
      }
    }
    const found = DEMO_USERS.find((u) => u.id === sellerId);
    return found ? { seller: found, completedOrders: found.completedDeliveriesDemo } : undefined;
  },

  getUserById(userId: string): UserProfile | undefined {
    return DEMO_USERS.find((u) => u.id === userId);
  },
};

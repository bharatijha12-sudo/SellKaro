import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SELLKARO_THEMES, SellKaroThemeId } from '../config/constants';
import { DEMO_ADDRESSES } from '../mocks/users';
import { getAuthToken, isLiveApiConfigured, setAuthToken } from '../services/apiClient';
import { authService, saveUserRolePreference } from '../services/authService';
import { orderService } from '../services/orderService';
import { AuthSession, DeliveryAddress, UserProfile, UserRole } from '../types/auth';
import { MarketplaceKind } from '../types/product';

const THEME_STORAGE_KEY = 'sellkaro_theme';

function getInitialTheme(): SellKaroThemeId {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved && SELLKARO_THEMES.some((t) => t.id === saved)) {
      return saved as SellKaroThemeId;
    }
  } catch {
    // ignore storage restriction
  }
  return 'editorial';
}

export interface CartItem {
  id: string;
  kind: MarketplaceKind;
  listingId: string;
  title: string;
  sellerId: string;
  sellerName: string;
  priceInr: number;
  packageName?: string;
  deliveryDays?: number;
  image: string;
  reportId: string | null;
}

export interface ToastMessage {
  id: string;
  tone: 'trust' | 'warn' | 'danger' | 'neutral';
  title: string;
  description?: string;
}

interface AppContextValue {
  theme: SellKaroThemeId;
  setTheme: (theme: SellKaroThemeId) => void;
  announcementDismissed: boolean;
  dismissAnnouncement: () => void;
  session: AuthSession | null;
  user: UserProfile | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  signInWithCredentials: (email: string, password: string) => Promise<AuthSession>;
  signInDemo: (role: UserRole) => Promise<void>;
  switchSessionRoleView: (role: UserRole) => void;
  registerAccount: (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    city: string;
    role: UserRole;
    otpVerifiedDemo: boolean;
    bio?: string;
    specialties?: string[];
  }) => Promise<AuthSession>;
  registerDemo: (payload: {
    name: string;
    city: string;
    role: UserRole;
    otpVerifiedDemo: boolean;
    bio?: string;
    specialties?: string[];
  }) => Promise<AuthSession>;
  signOut: () => void;
  wishlistIds: string[];
  toggleWishlist: (listingId: string) => void;
  compareIds: string[];
  toggleCompare: (listingId: string) => void;
  clearCompare: () => void;
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  addresses: DeliveryAddress[];
  addAddress: (addr: DeliveryAddress) => void;
  removeAddress: (id: string) => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<SellKaroThemeId>(getInitialTheme);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  // IMPORTANT: Never auto-sign in visitors. Start unauthenticated unless a valid JWT exists in localStorage.
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() => Boolean(getAuthToken()));

  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [addresses, setAddresses] = useState<DeliveryAddress[]>(DEMO_ADDRESSES);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore SSR/restricted storage
    }
  }, [theme]);

  const setTheme = useCallback((nextTheme: SellKaroThemeId) => {
    setThemeState(nextTheme);
  }, []);

  const dismissAnnouncement = useCallback(() => {
    setAnnouncementDismissed(true);
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const syncUserResources = useCallback(async () => {
    if (!isLiveApiConfigured() || !getAuthToken()) return;
    try {
      const [wish, addrs] = await Promise.all([
        orderService.getWishlist().catch(() => null),
        orderService.getAddresses().catch(() => null),
      ]);
      if (wish) setWishlistIds(wish);
      if (addrs && addrs.length > 0) setAddresses(addrs);
    } catch {
      // keep fallback state
    }
  }, []);

  // Only restore real persisted JWT session on initial page load; never auto-authenticate as a demo user
  useEffect(() => {
    const token = getAuthToken();
    if (!token || !isLiveApiConfigured()) {
      setAuthLoading(false);
      return;
    }
    let active = true;
    void authService
      .getCurrentSessionUser()
      .then((u) => {
        if (!active) return;
        if (u) {
          setSession({
            user: u,
            token,
            tokenType: 'JWT_BEARER',
            expiresAt: new Date(Date.now() + 7 * 86400_000).toISOString(),
          });
          void syncUserResources();
        } else {
          setAuthToken(null);
          setSession(null);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, [syncUserResources]);

  const refreshUser = useCallback(async () => {
    const u = await authService.getCurrentSessionUser();
    if (u) {
      setSession((prev) => ({
        user: u,
        token: prev?.token,
        tokenType: 'JWT_BEARER',
        expiresAt: new Date(Date.now() + 7 * 86400_000).toISOString(),
      }));
    }
  }, []);

  const signInWithCredentials = useCallback(
    async (email: string, password: string) => {
      const next = await authService.loginWithCredentials(email, password);
      setSession(next);
      await syncUserResources();
      pushToast({
        tone: 'trust',
        title: `Signed in as ${next.user.name}`,
        description: `Role: ${next.user.role.toUpperCase()}`,
      });
      return next;
    },
    [pushToast, syncUserResources]
  );

  const signInDemo = useCallback(
    async (role: UserRole) => {
      const next = await authService.signInDemo(role);
      setSession(next);
      await syncUserResources();
      pushToast({
        tone: 'trust',
        title: `Signed in as ${next.user.name} (${role.toUpperCase()})`,
        description:
          next.tokenType === 'JWT_BEARER'
            ? 'Authenticated via Express JWT backend.'
            : 'Offline demo session active.',
      });
    },
    [pushToast, syncUserResources]
  );

  const switchSessionRoleView = useCallback((role: UserRole) => {
    setSession((prev) => {
      if (!prev) return prev;
      saveUserRolePreference(prev.user.id, role);
      return {
        ...prev,
        user: { ...prev.user, role },
      };
    });
  }, []);

  const registerAccount = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      phone?: string;
      city: string;
      role: UserRole;
      otpVerifiedDemo: boolean;
      bio?: string;
      specialties?: string[];
    }) => {
      const next = await authService.registerAccount(payload);
      setSession(next);
      await syncUserResources();
      pushToast({
        tone: 'trust',
        title: `Welcome to SellKaro, ${next.user.name}!`,
        description: `Registered as ${next.user.role.toUpperCase()}.`,
      });
      return next;
    },
    [pushToast, syncUserResources]
  );

  const registerDemo = useCallback(
    async (payload: {
      name: string;
      city: string;
      role: UserRole;
      otpVerifiedDemo: boolean;
      bio?: string;
      specialties?: string[];
    }) => {
      const next = await authService.registerDemo(payload);
      setSession(next);
      pushToast({
        tone: 'trust',
        title: 'Account registered',
        description: 'Identity credential queued for admin review.',
      });
      return next;
    },
    [pushToast]
  );

  const signOut = useCallback(() => {
    setAuthToken(null);
    setSession(null);
    setWishlistIds([]);
    pushToast({ tone: 'neutral', title: 'Signed out' });
  }, [pushToast]);

  const toggleWishlist = useCallback(
    (listingId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(listingId);
        const next = exists ? prev.filter((id) => id !== listingId) : [...prev, listingId];
        if (isLiveApiConfigured() && getAuthToken()) {
          if (exists) void orderService.removeWishlist(listingId).catch(() => {});
          else void orderService.addWishlist(listingId).catch(() => {});
        }
        pushToast({
          tone: 'neutral',
          title: exists ? 'Removed from wishlist' : 'Saved to wishlist',
        });
        return next;
      });
    },
    [pushToast]
  );

  const toggleCompare = useCallback(
    (listingId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(listingId)) {
          return prev.filter((id) => id !== listingId);
        }
        if (prev.length >= 3) {
          pushToast({
            tone: 'warn',
            title: 'Comparison limit reached',
            description: 'Compare up to 3 products side by side.',
          });
          return prev;
        }
        return [...prev, listingId];
      });
    },
    [pushToast]
  );

  const clearCompare = useCallback(() => setCompareIds([]), []);

  const addToCart = useCallback(
    (item: CartItem) => {
      setCart((prev) => {
        const filtered = prev.filter((c) => c.listingId !== item.listingId);
        return [...filtered, item];
      });
      pushToast({
        tone: 'trust',
        title: 'Added to cart',
        description: item.packageName ? `${item.title} (${item.packageName})` : item.title,
      });
    },
    [pushToast]
  );

  const removeFromCart = useCallback((itemId: string) => {
    setCart((prev) => prev.filter((c) => c.id !== itemId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const addAddress = useCallback((addr: DeliveryAddress) => {
    setAddresses((prev) => [addr, ...prev.filter((a) => a.id !== addr.id)]);
  }, []);

  const removeAddress = useCallback((id: string) => {
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    if (isLiveApiConfigured() && getAuthToken()) {
      void orderService.deleteAddress(id).catch(() => {});
    }
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      theme,
      setTheme,
      announcementDismissed,
      dismissAnnouncement,
      session,
      user: session?.user ?? null,
      authLoading,
      refreshUser,
      signInWithCredentials,
      signInDemo,
      switchSessionRoleView,
      registerAccount,
      registerDemo,
      signOut,
      wishlistIds,
      toggleWishlist,
      compareIds,
      toggleCompare,
      clearCompare,
      cart,
      addToCart,
      removeFromCart,
      clearCart,
      addresses,
      addAddress,
      removeAddress,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      theme,
      setTheme,
      announcementDismissed,
      dismissAnnouncement,
      session,
      authLoading,
      refreshUser,
      signInWithCredentials,
      signInDemo,
      switchSessionRoleView,
      registerAccount,
      registerDemo,
      signOut,
      wishlistIds,
      toggleWishlist,
      compareIds,
      toggleCompare,
      clearCompare,
      cart,
      addToCart,
      removeFromCart,
      clearCart,
      addresses,
      addAddress,
      removeAddress,
      toasts,
      pushToast,
      dismissToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside AppProviders');
  return ctx;
}

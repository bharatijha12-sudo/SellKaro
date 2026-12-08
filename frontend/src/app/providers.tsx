import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { DEMO_ADDRESSES, DEMO_USERS } from '../mocks/users';
import { authService } from '../services/authService';
import { AuthSession, DeliveryAddress, UserProfile, UserRole } from '../types/auth';
import { MarketplaceKind } from '../types/product';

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
  session: AuthSession | null;
  user: UserProfile | null;
  signInDemo: (role: UserRole) => Promise<void>;
  registerDemo: (payload: { name: string; city: string; role: UserRole; otpVerifiedDemo: boolean }) => Promise<void>;
  signOut: () => void;
  wishlistIds: string[];
  toggleWishlist: (listingId: string) => void;
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  addresses: DeliveryAddress[];
  addAddress: (addr: DeliveryAddress) => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>({
    user: DEMO_USERS[0],
    tokenType: 'DEMO_SESSION',
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
  });
  const [wishlistIds, setWishlistIds] = useState<string[]>(['SK-P-1042', 'SK-S-2011']);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [addresses, setAddresses] = useState<DeliveryAddress[]>(DEMO_ADDRESSES);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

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

  const signInDemo = useCallback(
    async (role: UserRole) => {
      const next = await authService.signInDemo(role);
      setSession(next);
      pushToast({
        tone: 'trust',
        title: `Signed in as ${next.user.name} (${role.toUpperCase()} DEMO)`,
        description: 'Demo session active; no real credentials stored.',
      });
    },
    [pushToast]
  );

  const registerDemo = useCallback(
    async (payload: { name: string; city: string; role: UserRole; otpVerifiedDemo: boolean }) => {
      const next = await authService.registerDemo(payload);
      setSession(next);
      pushToast({
        tone: 'trust',
        title: 'Demo account registered',
        description: 'Identity credential queued for demo admin review.',
      });
    },
    [pushToast]
  );

  const signOut = useCallback(() => {
    setSession(null);
    pushToast({ tone: 'neutral', title: 'Signed out of demo session' });
  }, [pushToast]);

  const toggleWishlist = useCallback(
    (listingId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(listingId);
        const next = exists ? prev.filter((id) => id !== listingId) : [...prev, listingId];
        pushToast({
          tone: 'neutral',
          title: exists ? 'Removed from wishlist' : 'Saved to wishlist',
        });
        return next;
      });
    },
    [pushToast]
  );

  const addToCart = useCallback(
    (item: CartItem) => {
      setCart((prev) => {
        const filtered = prev.filter((c) => c.listingId !== item.listingId);
        return [...filtered, item];
      });
      pushToast({
        tone: 'trust',
        title: 'Added to checkout bag',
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
    setAddresses((prev) => [addr, ...prev]);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      signInDemo,
      registerDemo,
      signOut,
      wishlistIds,
      toggleWishlist,
      cart,
      addToCart,
      removeFromCart,
      clearCart,
      addresses,
      addAddress,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      session,
      signInDemo,
      registerDemo,
      signOut,
      wishlistIds,
      toggleWishlist,
      cart,
      addToCart,
      removeFromCart,
      clearCart,
      addresses,
      addAddress,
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

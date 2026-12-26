/**
 * ASTRO MILAAN — Dedicated Astrology Customer Authentication Context
 *
 * Completely isolated from Matrimonial authentication (`AppContext.isAuthenticated`),
 * Astrologer Portal authentication, and Admin authentication.
 * - Hydrates session ONLY via `GET /api/astrology/auth/me` (`astro_customer_session` HttpOnly cookie).
 * - NEVER stores tokens in localStorage or sessionStorage.
 * - Logout clears ONLY the Astrology Customer session.
 */
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  astrologyCustomerApi,
  type AstrologyCustomerProfile,
} from '../services/astrologyCustomerApi';

export type AstrologyAuthModalMode = 'login' | 'signup' | 'verify_otp' | 'forgot_password';

interface AstrologyAuthContextValue {
  customer: AstrologyCustomerProfile | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  isAuthModalOpen: boolean;
  authModalMode: AstrologyAuthModalMode;
  pendingVerifyIdentifier: string;
  pendingVerifyChannel: 'mobile' | 'email';
  openAuthModal: (mode?: AstrologyAuthModalMode, prefillIdentifier?: string) => void;
  closeAuthModal: () => void;
  setAuthModalMode: (mode: AstrologyAuthModalMode) => void;
  setPendingVerification: (identifier: string, channel: 'mobile' | 'email') => void;
  refreshCustomer: () => Promise<AstrologyCustomerProfile | null>;
  setAuthenticatedCustomer: (customer: AstrologyCustomerProfile) => void;
  logout: () => Promise<void>;
}

const AstrologyAuthContext = createContext<AstrologyAuthContextValue | null>(null);

export const AstrologyAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [customer, setCustomer] = useState<AstrologyCustomerProfile | null>(null);
  const [isHydrating, setIsHydrating] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<AstrologyAuthModalMode>('login');
  const [pendingVerifyIdentifier, setPendingVerifyIdentifier] = useState<string>('');
  const [pendingVerifyChannel, setPendingVerifyChannel] = useState<'mobile' | 'email'>('mobile');

  const refreshCustomer = useCallback(async (): Promise<AstrologyCustomerProfile | null> => {
    try {
      const res = await astrologyCustomerApi.getMe();
      if (res.authenticated && res.customer) {
        setCustomer(res.customer);
        return res.customer;
      }
      setCustomer(null);
      return null;
    } catch {
      setCustomer(null);
      return null;
    }
  }, []);

  // Hydrate dedicated Astrology Customer session on website load
  useEffect(() => {
    let mounted = true;
    const isAdminOrAstrologerShell =
      typeof window !== 'undefined' &&
      (window.location.pathname.startsWith('/admin') ||
        window.location.pathname === '/astrologer' ||
        window.location.pathname.startsWith('/astrologer/'));

    if (isAdminOrAstrologerShell) {
      setIsHydrating(false);
      return;
    }

    refreshCustomer()
      .then((restored) => {
        if (!mounted || typeof window === 'undefined') return;
        const normalizedPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
        if (!restored && normalizedPath === '/astrology/login') {
          setAuthModalMode('login');
          setIsAuthModalOpen(true);
        } else if (!restored && normalizedPath === '/astrology/signup') {
          setAuthModalMode('signup');
          setIsAuthModalOpen(true);
        }
      })
      .finally(() => {
        if (mounted) setIsHydrating(false);
      });

    return () => {
      mounted = false;
    };
  }, [refreshCustomer]);

  const openAuthModal = useCallback(
    (mode: AstrologyAuthModalMode = 'login', prefillIdentifier?: string) => {
      setAuthModalMode(mode);
      if (prefillIdentifier) {
        setPendingVerifyIdentifier(prefillIdentifier);
      }
      setIsAuthModalOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const setPendingVerification = useCallback((identifier: string, channel: 'mobile' | 'email') => {
    setPendingVerifyIdentifier(identifier);
    setPendingVerifyChannel(channel);
  }, []);

  const setAuthenticatedCustomer = useCallback((nextCustomer: AstrologyCustomerProfile) => {
    setCustomer(nextCustomer);
  }, []);

  const logout = useCallback(async () => {
    try {
      await astrologyCustomerApi.logout();
    } catch {
      // Clear local Astrology state even if network request fails
    } finally {
      setCustomer(null);
    }
  }, []);

  return (
    <AstrologyAuthContext.Provider
      value={{
        customer,
        isAuthenticated: Boolean(customer),
        isHydrating,
        isAuthModalOpen,
        authModalMode,
        pendingVerifyIdentifier,
        pendingVerifyChannel,
        openAuthModal,
        closeAuthModal,
        setAuthModalMode,
        setPendingVerification,
        refreshCustomer,
        setAuthenticatedCustomer,
        logout,
      }}
    >
      {children}
    </AstrologyAuthContext.Provider>
  );
};

export function useAstrologyAuth(): AstrologyAuthContextValue {
  const ctx = useContext(AstrologyAuthContext);
  if (!ctx) {
    throw new Error('useAstrologyAuth must be used inside AstrologyAuthProvider');
  }
  return ctx;
}

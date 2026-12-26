import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  astrologerPortalApi,
  type AuthenticatedAstrologerAccount,
} from '../../services/astrologerPortalApi';

export interface AstrologerLiveContextValue {
  account: AuthenticatedAstrologerAccount | null;
  isCheckingSession: boolean;
  isAuthenticated: boolean;
  mustChangePassword: boolean;
  refreshSession: () => Promise<AuthenticatedAstrologerAccount | null>;
  setAuthenticatedAccount: (acc: AuthenticatedAstrologerAccount | null) => void;
  logout: () => Promise<void>;
  toggleOnline: () => Promise<void>;
}

const AstrologerLiveContext = createContext<AstrologerLiveContextValue | null>(null);

export const AstrologerLiveProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [account, setAccount] = useState<AuthenticatedAstrologerAccount | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  const refreshSession = useCallback(async (): Promise<AuthenticatedAstrologerAccount | null> => {
    try {
      const res = await astrologerPortalApi.me();
      setAccount(res.astrologer);
      return res.astrologer;
    } catch {
      setAccount(null);
      return null;
    } finally {
      setIsCheckingSession(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const logout = useCallback(async () => {
    try {
      await astrologerPortalApi.logout();
    } finally {
      setAccount(null);
    }
  }, []);

  const toggleOnline = useCallback(async () => {
    if (!account?.profile) return;
    const nextOnline = !account.profile.isOnline;
    const res = await astrologerPortalApi.updateAvailability({ isOnline: nextOnline });
    setAccount(res.astrologer);
  }, [account]);

  return (
    <AstrologerLiveContext.Provider
      value={{
        account,
        isCheckingSession,
        isAuthenticated: Boolean(account),
        mustChangePassword: Boolean(account?.mustChangePassword),
        refreshSession,
        setAuthenticatedAccount: setAccount,
        logout,
        toggleOnline,
      }}
    >
      {children}
    </AstrologerLiveContext.Provider>
  );
};

export function useAstrologerLive(): AstrologerLiveContextValue {
  const ctx = useContext(AstrologerLiveContext);
  if (!ctx) {
    throw new Error('useAstrologerLive must be used within AstrologerLiveProvider');
  }
  return ctx;
}

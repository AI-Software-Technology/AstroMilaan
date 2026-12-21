import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from './AppContext';
import {
  BirthProfileDraftInput,
  MAX_SAVED_BIRTH_PROFILES,
  SavedBirthProfile,
  generateBirthProfileId,
  normalizeAccountKey,
  normalizeProfileDefaults,
  sanitizeBirthProfileInput,
} from '../utils/calculators/birthProfiles';

const STORAGE_PROFILES_KEY = 'astromilaan_saved_birth_profiles_v1';
const STORAGE_ACTIVE_ID_KEY = 'astromilaan_active_birth_profile_id_v1';

export type ProfileSyncStatus = 'local' | 'syncing' | 'synced';

export interface BirthProfilesContextValue {
  profiles: SavedBirthProfile[];
  activeProfileId: string | null;
  activeProfile: SavedBirthProfile | null;
  syncStatus: ProfileSyncStatus;
  accountSynced: boolean;
  setActiveProfileId: (id: string | null) => void;
  saveProfile: (input: BirthProfileDraftInput) => Promise<SavedBirthProfile | null>;
  deleteProfile: (id: string) => Promise<void>;
  setDefaultProfile: (id: string) => Promise<void>;
  isManagerOpen: boolean;
  managerPrefill: Partial<BirthProfileDraftInput> | null;
  openManager: (prefill?: Partial<BirthProfileDraftInput>) => void;
  closeManager: () => void;
}

const BirthProfilesContext = createContext<BirthProfilesContextValue | null>(null);

function readStoredProfiles(): SavedBirthProfile[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: SavedBirthProfile[] = [];
    for (const item of parsed.slice(0, MAX_SAVED_BIRTH_PROFILES)) {
      const clean = sanitizeBirthProfileInput(item);
      if (clean) valid.push(clean);
    }
    return normalizeProfileDefaults(valid);
  } catch {
    return [];
  }
}

function writeStoredProfiles(profiles: SavedBirthProfile[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    // ignore storage quota errors
  }
}

function readStoredActiveId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(STORAGE_ACTIVE_ID_KEY) || null;
  } catch {
    return null;
  }
}

function writeStoredActiveId(id: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (id) window.localStorage.setItem(STORAGE_ACTIVE_ID_KEY, id);
    else window.localStorage.removeItem(STORAGE_ACTIVE_ID_KEY);
  } catch {
    // ignore
  }
}

export const BirthProfilesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user, showToast } = useApp();

  const [profiles, setProfiles] = useState<SavedBirthProfile[]>(() => readStoredProfiles());
  const [activeProfileId, setActiveProfileIdState] = useState<string | null>(() => {
    const storedId = readStoredActiveId();
    const initial = readStoredProfiles();
    if (storedId && initial.some((p) => p.id === storedId)) return storedId;
    const def = initial.find((p) => p.isDefault) ?? initial[0];
    return def ? def.id : null;
  });
  const [syncStatus, setSyncStatus] = useState<ProfileSyncStatus>('local');
  const [isManagerOpen, setIsManagerOpen] = useState(false);
  const [managerPrefill, setManagerPrefill] = useState<Partial<BirthProfileDraftInput> | null>(null);

  const accountKey = useMemo(() => {
    if (!isAuthenticated) return null;
    return normalizeAccountKey(user?.email || user?.id || null);
  }, [isAuthenticated, user?.email, user?.id]);

  const syncedAccountRef = useRef<string | null>(null);

  // Keep localStorage mirrored on every change
  useEffect(() => {
    writeStoredProfiles(profiles);
  }, [profiles]);

  useEffect(() => {
    writeStoredActiveId(activeProfileId);
  }, [activeProfileId]);

  // Keep activeProfileId valid when profiles change
  useEffect(() => {
    if (profiles.length === 0) {
      if (activeProfileId !== null) setActiveProfileIdState(null);
      return;
    }
    if (!activeProfileId || !profiles.some((p) => p.id === activeProfileId)) {
      const def = profiles.find((p) => p.isDefault) ?? profiles[0];
      setActiveProfileIdState(def.id);
    }
  }, [profiles, activeProfileId]);

  // Auto-sync guest localStorage profiles with MongoDB Atlas whenever signed in
  useEffect(() => {
    if (!accountKey) {
      syncedAccountRef.current = null;
      setSyncStatus('local');
      return;
    }
    if (syncedAccountRef.current === accountKey) return;

    let cancelled = false;
    syncedAccountRef.current = accountKey;
    setSyncStatus('syncing');

    const localSnapshot = readStoredProfiles();
    fetch('/api/birth-profiles/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accountKey,
        localProfiles: localSnapshot,
      }),
    })
      .then(async (resp) => {
        if (!resp.ok) throw new Error('Sync failed');
        return resp.json();
      })
      .then((data) => {
        if (cancelled) return;
        if (Array.isArray(data.profiles)) {
          const valid = normalizeProfileDefaults(
            data.profiles
              .map((item: unknown) => sanitizeBirthProfileInput(item))
              .filter(Boolean) as SavedBirthProfile[]
          );
          setProfiles(valid);
        }
        setSyncStatus('synced');
      })
      .catch(() => {
        if (!cancelled) {
          // Graceful guest-first fallback: browser storage continues working seamlessly
          setSyncStatus('local');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [accountKey]);

  const setActiveProfileId = useCallback((id: string | null) => {
    setActiveProfileIdState(id);
  }, []);

  const saveProfile = useCallback(
    async (input: BirthProfileDraftInput): Promise<SavedBirthProfile | null> => {
      const clean = sanitizeBirthProfileInput({
        ...input,
        id: input.id || generateBirthProfileId(),
        updatedAt: new Date().toISOString(),
      });
      if (!clean) {
        showToast('Please enter a valid name and date of birth to save a profile.', 'error');
        return null;
      }

      // Optimistically update local state & localStorage first for instant UX
      let savedResult = clean;
      setProfiles((prev) => {
        const exists = prev.some((p) => p.id === clean.id);
        if (!exists && prev.length >= MAX_SAVED_BIRTH_PROFILES) {
          showToast(
            `You can save up to ${MAX_SAVED_BIRTH_PROFILES} birth profiles. Delete an unused one first.`,
            'error'
          );
          return prev;
        }
        const shouldDefault = clean.isDefault || prev.length === 0;
        const base = prev.map((p) => (shouldDefault ? { ...p, isDefault: false } : p));
        savedResult = { ...clean, isDefault: shouldDefault };
        const nextList = exists
          ? base.map((p) => (p.id === savedResult.id ? savedResult : p))
          : [savedResult, ...base];
        return normalizeProfileDefaults(nextList);
      });
      setActiveProfileIdState(savedResult.id);

      // Mirror to MongoDB Atlas when signed in
      if (accountKey) {
        try {
          setSyncStatus('syncing');
          const resp = await fetch('/api/birth-profiles', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accountKey, profile: savedResult }),
          });
          if (resp.ok) {
            const data = await resp.json();
            if (Array.isArray(data.profiles)) {
              setProfiles(normalizeProfileDefaults(data.profiles));
            }
            setSyncStatus('synced');
          } else {
            setSyncStatus('local');
          }
        } catch {
          setSyncStatus('local');
        }
      }

      return savedResult;
    },
    [accountKey, showToast]
  );

  const deleteProfile = useCallback(
    async (id: string): Promise<void> => {
      setProfiles((prev) => normalizeProfileDefaults(prev.filter((p) => p.id !== id)));
      if (accountKey) {
        try {
          setSyncStatus('syncing');
          const resp = await fetch(
            `/api/birth-profiles/${encodeURIComponent(id)}?accountKey=${encodeURIComponent(accountKey)}`,
            { method: 'DELETE' }
          );
          if (resp.ok) {
            const data = await resp.json();
            if (Array.isArray(data.profiles)) {
              setProfiles(normalizeProfileDefaults(data.profiles));
            }
            setSyncStatus('synced');
          } else {
            setSyncStatus('local');
          }
        } catch {
          setSyncStatus('local');
        }
      }
    },
    [accountKey]
  );

  const setDefaultProfile = useCallback(
    async (id: string): Promise<void> => {
      setProfiles((prev) =>
        normalizeProfileDefaults(
          prev.map((p) => ({
            ...p,
            isDefault: p.id === id,
            updatedAt: p.id === id ? new Date().toISOString() : p.updatedAt,
          }))
        )
      );
      setActiveProfileIdState(id);

      if (accountKey) {
        try {
          setSyncStatus('syncing');
          const resp = await fetch(`/api/birth-profiles/${encodeURIComponent(id)}/default`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accountKey }),
          });
          if (resp.ok) {
            const data = await resp.json();
            if (Array.isArray(data.profiles)) {
              setProfiles(normalizeProfileDefaults(data.profiles));
            }
            setSyncStatus('synced');
          } else {
            setSyncStatus('local');
          }
        } catch {
          setSyncStatus('local');
        }
      }
    },
    [accountKey]
  );

  const openManager = useCallback((prefill?: Partial<BirthProfileDraftInput>) => {
    setManagerPrefill(prefill ?? null);
    setIsManagerOpen(true);
  }, []);

  const closeManager = useCallback(() => {
    setIsManagerOpen(false);
    setManagerPrefill(null);
  }, []);

  const activeProfile = useMemo(() => {
    if (!activeProfileId) return profiles.find((p) => p.isDefault) ?? profiles[0] ?? null;
    return profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? null;
  }, [profiles, activeProfileId]);

  const value: BirthProfilesContextValue = useMemo(
    () => ({
      profiles,
      activeProfileId,
      activeProfile,
      syncStatus,
      accountSynced: Boolean(accountKey && syncStatus === 'synced'),
      setActiveProfileId,
      saveProfile,
      deleteProfile,
      setDefaultProfile,
      isManagerOpen,
      managerPrefill,
      openManager,
      closeManager,
    }),
    [
      profiles,
      activeProfileId,
      activeProfile,
      syncStatus,
      accountKey,
      setActiveProfileId,
      saveProfile,
      deleteProfile,
      setDefaultProfile,
      isManagerOpen,
      managerPrefill,
      openManager,
      closeManager,
    ]
  );

  return <BirthProfilesContext.Provider value={value}>{children}</BirthProfilesContext.Provider>;
};

export function useBirthProfiles(): BirthProfilesContextValue {
  const ctx = useContext(BirthProfilesContext);
  if (!ctx) {
    throw new Error('useBirthProfiles must be used within a BirthProfilesProvider');
  }
  return ctx;
}

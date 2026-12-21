/**
 * ASTRO MILAAN — Saved Birth Profiles Shared Types, Validation & Merge Utilities
 *
 * Used identically on client (localStorage + UI autofill across 24 calculators)
 * and server (MongoDB Atlas account sync).
 *
 * Privacy invariant: Never stores mobile phone numbers or vehicle plate numbers.
 */

export type BirthProfileRelation = 'self' | 'partner' | 'family' | 'friend' | 'other';
export type BirthProfileGender = 'male' | 'female' | 'other';

export interface SavedBirthProfile {
  id: string;
  label: string;
  relation: BirthProfileRelation;
  fullName: string;
  gender: BirthProfileGender;
  dob: string; // YYYY-MM-DD
  tob: string; // HH:MM
  timeUnknown: boolean;
  place: string; // "New Delhi, Delhi, India"
  cityName: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezone: number;
  timezoneId: string;
  isDefault: boolean;
  updatedAt: string; // ISO string
}

export type BirthProfileDraftInput = Omit<SavedBirthProfile, 'id' | 'updatedAt'> & {
  id?: string;
  updatedAt?: string;
};

export const MAX_SAVED_BIRTH_PROFILES = 20;

export const RELATION_LABELS: Record<BirthProfileRelation, string> = {
  self: 'Self',
  partner: 'Partner',
  family: 'Family',
  friend: 'Friend',
  other: 'Other',
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24H_RE = /^\d{1,2}:\d{2}$/;
const VALID_RELATIONS: ReadonlySet<string> = new Set(['self', 'partner', 'family', 'friend', 'other']);
const VALID_GENDERS: ReadonlySet<string> = new Set(['male', 'female', 'other']);

export function generateBirthProfileId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `bp_${Date.now().toString(36)}_${rand}`;
}

export function normalizeAccountKey(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned || cleaned.length > 120) return null;
  // Allow valid email or internal alphanumeric user id
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) return cleaned;
  if (/^[a-z0-9._-]{3,80}$/.test(cleaned)) return cleaned;
  return null;
}

export function sanitizeBirthProfileInput(raw: unknown): SavedBirthProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const fullName = typeof obj.fullName === 'string' ? obj.fullName.trim().slice(0, 80) : '';
  const dob = typeof obj.dob === 'string' ? obj.dob.trim() : '';
  if (fullName.length < 1 || !ISO_DATE_RE.test(dob)) return null;

  // Validate real calendar date (no rollover like 2024-02-31)
  const [y, m, d] = dob.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    y < 1900 ||
    y > 2100 ||
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }

  const timeUnknown = Boolean(obj.timeUnknown);
  const rawTob = typeof obj.tob === 'string' ? obj.tob.trim() : '09:30';
  const tob = TIME_24H_RE.test(rawTob) ? rawTob.padStart(5, '0') : '09:30';

  const relation: BirthProfileRelation =
    typeof obj.relation === 'string' && VALID_RELATIONS.has(obj.relation)
      ? (obj.relation as BirthProfileRelation)
      : 'self';

  const gender: BirthProfileGender =
    typeof obj.gender === 'string' && VALID_GENDERS.has(obj.gender)
      ? (obj.gender as BirthProfileGender)
      : 'other';

  const labelRaw = typeof obj.label === 'string' ? obj.label.trim().slice(0, 40) : '';
  const label = labelRaw || fullName.split(/\s+/)[0] || RELATION_LABELS[relation];

  const lat = Number(obj.lat);
  const lng = Number(obj.lng);
  const timezone = Number(obj.timezone);
  const hasValidCoords =
    Number.isFinite(lat) &&
    lat >= -90 &&
    lat <= 90 &&
    Number.isFinite(lng) &&
    lng >= -180 &&
    lng <= 180;

  const finalLat = hasValidCoords ? lat : 28.6139;
  const finalLng = hasValidCoords ? lng : 77.209;
  const finalTz = Number.isFinite(timezone) && timezone >= -12 && timezone <= 14 ? timezone : 5.5;
  const timezoneId =
    typeof obj.timezoneId === 'string' && obj.timezoneId.trim().length > 0
      ? obj.timezoneId.trim().slice(0, 60)
      : 'Asia/Kolkata';

  const cityName =
    typeof obj.cityName === 'string' && obj.cityName.trim()
      ? obj.cityName.trim().slice(0, 80)
      : 'New Delhi';
  const state =
    typeof obj.state === 'string' && obj.state.trim()
      ? obj.state.trim().slice(0, 80)
      : 'Delhi';
  const country =
    typeof obj.country === 'string' && obj.country.trim()
      ? obj.country.trim().slice(0, 80)
      : 'India';
  const place =
    typeof obj.place === 'string' && obj.place.trim()
      ? obj.place.trim().slice(0, 160)
      : `${cityName}, ${state}, ${country}`;

  const rawId = typeof obj.id === 'string' ? obj.id.trim().slice(0, 64) : '';
  const id = rawId && /^[a-zA-Z0-9_-]+$/.test(rawId) ? rawId : generateBirthProfileId();

  const updatedAt =
    typeof obj.updatedAt === 'string' && !Number.isNaN(Date.parse(obj.updatedAt))
      ? obj.updatedAt
      : new Date().toISOString();

  return {
    id,
    label,
    relation,
    fullName,
    gender,
    dob,
    tob,
    timeUnknown,
    place,
    cityName,
    state,
    country,
    lat: finalLat,
    lng: finalLng,
    timezone: finalTz,
    timezoneId,
    isDefault: Boolean(obj.isDefault),
    updatedAt,
  };
}

/**
 * Normalizes default flag so at most one profile is marked default (picking the first if none set).
 */
export function normalizeProfileDefaults(profiles: SavedBirthProfile[]): SavedBirthProfile[] {
  if (profiles.length === 0) return [];
  const defaultIdx = profiles.findIndex((p) => p.isDefault);
  const chosenIdx = defaultIdx >= 0 ? defaultIdx : 0;
  return profiles.map((p, idx) => ({
    ...p,
    isDefault: idx === chosenIdx,
  }));
}

/**
 * Deterministic merge of local (guest browser) and remote (MongoDB Atlas account) profiles.
 * - Matches by `id`, or deduplicates identical `(fullName.toLowerCase(), dob, place.toLowerCase())` entries.
 * - Newer `updatedAt` wins on conflicts.
 * - Caps at `MAX_SAVED_BIRTH_PROFILES` and preserves a single default profile.
 */
export function mergeBirthProfiles(
  localProfiles: SavedBirthProfile[],
  remoteProfiles: SavedBirthProfile[]
): SavedBirthProfile[] {
  const byId = new Map<string, SavedBirthProfile>();
  const byFingerprint = new Map<string, string>();

  const fingerprint = (p: SavedBirthProfile) =>
    `${p.fullName.trim().toLowerCase()}|${p.dob}|${p.cityName.trim().toLowerCase()}`;

  const ingest = (incoming: SavedBirthProfile) => {
    const fp = fingerprint(incoming);
    const existingById = byId.get(incoming.id);
    const existingIdByFp = byFingerprint.get(fp);
    const existing = existingById ?? (existingIdByFp ? byId.get(existingIdByFp) : undefined);

    if (!existing) {
      byId.set(incoming.id, incoming);
      byFingerprint.set(fp, incoming.id);
      return;
    }

    const incomingTime = Date.parse(incoming.updatedAt) || 0;
    const existingTime = Date.parse(existing.updatedAt) || 0;
    if (incomingTime >= existingTime) {
      // Keep canonical remote/existing ID if matched via fingerprint
      const winner: SavedBirthProfile = {
        ...incoming,
        id: existing.id,
        isDefault: incoming.isDefault || existing.isDefault,
      };
      byId.set(existing.id, winner);
      byFingerprint.set(fp, existing.id);
    } else if (incoming.isDefault && !existing.isDefault) {
      byId.set(existing.id, { ...existing, isDefault: true });
    }
  };

  for (const r of remoteProfiles) ingest(r);
  for (const l of localProfiles) ingest(l);

  const merged = Array.from(byId.values())
    .sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
      return (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0);
    })
    .slice(0, MAX_SAVED_BIRTH_PROFILES);

  return normalizeProfileDefaults(merged);
}

/**
 * Formats a compact display date for profile chips (e.g., "15 Aug 1995").
 */
export function formatProfileShortDate(isoDob: string): string {
  const parts = isoDob.split('-').map(Number);
  if (parts.length !== 3) return isoDob;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [y, m, d] = parts;
  if (!months[m - 1]) return isoDob;
  return `${String(d).padStart(2, '0')} ${months[m - 1]} ${y}`;
}

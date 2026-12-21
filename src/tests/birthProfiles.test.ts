import { describe, expect, it } from 'vitest';
import {
  MAX_SAVED_BIRTH_PROFILES,
  SavedBirthProfile,
  formatProfileShortDate,
  mergeBirthProfiles,
  normalizeAccountKey,
  normalizeProfileDefaults,
  sanitizeBirthProfileInput,
} from '../utils/calculators/birthProfiles';

const makeProfile = (overrides: Partial<SavedBirthProfile> = {}): SavedBirthProfile => ({
  id: 'bp_1',
  label: 'Self',
  relation: 'self',
  fullName: 'Aarav Sharma',
  gender: 'male',
  dob: '1995-08-15',
  tob: '09:30',
  timeUnknown: false,
  place: 'New Delhi, Delhi, India',
  cityName: 'New Delhi',
  state: 'Delhi',
  country: 'India',
  lat: 28.6139,
  lng: 77.209,
  timezone: 5.5,
  timezoneId: 'Asia/Kolkata',
  isDefault: true,
  updatedAt: '2026-01-10T10:00:00.000Z',
  ...overrides,
});

describe('ASTRO MILAAN — Saved Birth Profiles Engine & Sync Merge', () => {
  it('validates and sanitizes birth profiles while rejecting rollover/invalid dates', () => {
    const valid = sanitizeBirthProfileInput({
      fullName: '  Diya Kapoor  ',
      dob: '1998-04-21',
      tob: '14:45',
      relation: 'partner',
      gender: 'female',
      cityName: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      lat: 19.076,
      lng: 72.8777,
      timezone: 5.5,
      timezoneId: 'Asia/Kolkata',
    });
    expect(valid).not.toBeNull();
    expect(valid?.fullName).toBe('Diya Kapoor');
    expect(valid?.label).toBe('Diya');
    expect(valid?.place).toBe('Mumbai, Maharashtra, India');

    // Reject impossible calendar rollover dates (Feb 30) and empty names
    expect(sanitizeBirthProfileInput({ fullName: 'Test', dob: '1998-02-30' })).toBeNull();
    expect(sanitizeBirthProfileInput({ fullName: '', dob: '1998-04-21' })).toBeNull();
    expect(sanitizeBirthProfileInput({ fullName: 'Test', dob: 'not-a-date' })).toBeNull();
  });

  it('normalizes valid account keys and rejects malformed values', () => {
    expect(normalizeAccountKey('  User@Example.COM ')).toBe('user@example.com');
    expect(normalizeAccountKey('usr_demo_001')).toBe('usr_demo_001');
    expect(normalizeAccountKey('')).toBeNull();
    expect(normalizeAccountKey('bad key with spaces!')).toBeNull();
  });

  it('merges guest browser profiles with remote account profiles deterministically without duplicates', () => {
    const remoteSelfOld = makeProfile({
      id: 'bp_remote_self',
      label: 'Self',
      tob: '09:00',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    const localSelfNewer = makeProfile({
      id: 'bp_local_self',
      label: 'Me',
      tob: '09:30',
      updatedAt: '2026-02-01T00:00:00.000Z',
    });
    const localPartner = makeProfile({
      id: 'bp_partner',
      label: 'Partner',
      relation: 'partner',
      fullName: 'Ananya Verma',
      gender: 'female',
      dob: '1997-11-04',
      cityName: 'Jaipur',
      isDefault: false,
      updatedAt: '2026-02-02T00:00:00.000Z',
    });

    const merged = mergeBirthProfiles([localSelfNewer, localPartner], [remoteSelfOld]);
    expect(merged.length).toBe(2);
    const selfMerged = merged.find((p) => p.fullName === 'Aarav Sharma');
    expect(selfMerged?.id).toBe('bp_remote_self'); // preserves canonical remote ID
    expect(selfMerged?.tob).toBe('09:30'); // newer timestamp wins
    expect(selfMerged?.label).toBe('Me');
    expect(merged.filter((p) => p.isDefault).length).toBe(1);
  });

  it('caps merged profiles at MAX_SAVED_BIRTH_PROFILES and guarantees exactly one default', () => {
    const many = Array.from({ length: MAX_SAVED_BIRTH_PROFILES + 5 }, (_, idx) =>
      makeProfile({
        id: `bp_${idx}`,
        fullName: `Person ${idx}`,
        dob: `1990-01-${String((idx % 28) + 1).padStart(2, '0')}`,
        isDefault: false,
        updatedAt: new Date(2026, 0, idx + 1).toISOString(),
      })
    );
    const merged = mergeBirthProfiles(many, []);
    expect(merged.length).toBe(MAX_SAVED_BIRTH_PROFILES);
    expect(merged.filter((p) => p.isDefault).length).toBe(1);
    expect(normalizeProfileDefaults([]).length).toBe(0);
  });

  it('formats short profile dates cleanly', () => {
    expect(formatProfileShortDate('1995-08-15')).toBe('15 Aug 1995');
    expect(formatProfileShortDate('2000-02-29')).toBe('29 Feb 2000');
  });
});

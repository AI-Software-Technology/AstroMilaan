/**
 * ASTRO MILAAN — Milestone B: Customer Account Portal Service
 *
 * Provides authoritative server-side logic for:
 *  - Personal & Astrology Biodata validation and Profile Completion % (12 fields)
 *  - Secure Profile Photo upload validation (MIME + binary magic bytes + 2 MB cap)
 *  - Birth Details geocoding/timezone resolution + authentic Standard Lahiri Ayanamsha
 *    (Chitra Paksha) Vedic Moon Sign (Rashi) & Nakshatra calculation via `kundliEngine`
 *  - Strict customer-scoped Consultations, Store Orders, My Wallet, and Saved Addresses
 */
import crypto from 'node:crypto';
import tzlookup from 'tz-lookup';
import {
  AstrologerModel,
  ConsultationModel,
  CustomerUserModel,
  OrderModel,
  ProductModel,
  WalletTransactionModel,
  type IConsultation,
  type ICustomerAddress,
  type ICustomerUser,
  type IOrder,
  type IOrderTimelineStep,
  type IWalletTransaction,
} from '../db/models';
import {
  calculateKundli,
  resolveHistoricalBirthTime,
} from '../../src/utils/kundliEngine';
import { CURATED_CITIES, searchCities, type CityResult } from '../utils/kundliCities';
import { normalizeFullName, normalizeIndianMobile } from './customerAccountService';

// ============================================================================
// Constants & Vedic Rashi Lookup (Standard Lahiri / Chitra Paksha Sidereal)
// ============================================================================
export const MAX_PROFILE_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB

const VEDIC_RASHI_LIST = [
  { sanskrit: 'Mesha', english: 'Aries', full: 'Mesha (Aries)' },
  { sanskrit: 'Vrishabha', english: 'Taurus', full: 'Vrishabha (Taurus)' },
  { sanskrit: 'Mithuna', english: 'Gemini', full: 'Mithuna (Gemini)' },
  { sanskrit: 'Karka', english: 'Cancer', full: 'Karka (Cancer)' },
  { sanskrit: 'Simha', english: 'Leo', full: 'Simha (Leo)' },
  { sanskrit: 'Kanya', english: 'Virgo', full: 'Kanya (Virgo)' },
  { sanskrit: 'Tula', english: 'Libra', full: 'Tula (Libra)' },
  { sanskrit: 'Vrishchika', english: 'Scorpio', full: 'Vrishchika (Scorpio)' },
  { sanskrit: 'Dhanu', english: 'Sagittarius', full: 'Dhanu (Sagittarius)' },
  { sanskrit: 'Makara', english: 'Capricorn', full: 'Makara (Capricorn)' },
  { sanskrit: 'Kumbha', english: 'Aquarius', full: 'Kumbha (Aquarius)' },
  { sanskrit: 'Meena', english: 'Pisces', full: 'Meena (Pisces)' },
] as const;

export const ALLOWED_GENDERS = ['Male', 'Female', 'Other'] as const;
export const ALLOWED_MARITAL_STATUSES = [
  'Single',
  'Married',
  'Divorced',
  'Widowed',
  'Separated',
  'Prefer not to say',
] as const;
export const ALLOWED_ADDRESS_TYPES = ['Home', 'Office', 'Other'] as const;

// ============================================================================
// Profile Completion Calculator (12 Personal & Astrology Biodata Fields)
// ============================================================================
export interface ProfileCompletionSummary {
  percent: number;
  completed: boolean;
  completedFields: number;
  totalFields: number;
  missingFields: string[];
}

export function computeCustomerProfileCompletion(doc: Partial<ICustomerUser>): ProfileCompletionSummary {
  const checks: Array<{ key: string; present: boolean }> = [
    { key: 'fullName', present: Boolean(doc.full_name && doc.full_name.trim().length >= 2) },
    { key: 'gender', present: Boolean(doc.gender && ALLOWED_GENDERS.includes(doc.gender)) },
    { key: 'dateOfBirth', present: Boolean(doc.date_of_birth && /^\d{4}-\d{2}-\d{2}$/.test(doc.date_of_birth)) },
    { key: 'timeOfBirth', present: Boolean(doc.time_of_birth && /^\d{1,2}:\d{2}(:\d{2})?$/.test(doc.time_of_birth)) },
    { key: 'placeOfBirth', present: Boolean(doc.place_of_birth && doc.place_of_birth.trim().length >= 2) },
    { key: 'birthCountry', present: Boolean(doc.birth_country && doc.birth_country.trim().length >= 2) },
    { key: 'birthState', present: Boolean((doc.birth_state || doc.state) && String(doc.birth_state || doc.state).trim().length >= 2) },
    { key: 'birthCity', present: Boolean((doc.birth_city || doc.city) && String(doc.birth_city || doc.city).trim().length >= 2) },
    { key: 'currentLocation', present: Boolean(doc.current_location && doc.current_location.trim().length >= 2) },
    { key: 'profilePhoto', present: Boolean((doc.profile_photo_url || doc.avatar_url) && String(doc.profile_photo_url || doc.avatar_url).trim().length > 0) },
    { key: 'maritalStatus', present: Boolean(doc.marital_status && doc.marital_status.trim().length >= 2) },
    { key: 'occupation', present: Boolean(doc.occupation && doc.occupation.trim().length >= 2) },
  ];

  const completedFields = checks.filter((c) => c.present).length;
  const totalFields = checks.length;
  const percent = Math.round((completedFields / totalFields) * 100);
  const missingFields = checks.filter((c) => !c.present).map((c) => c.key);

  return {
    percent,
    completed: completedFields === totalFields,
    completedFields,
    totalFields,
    missingFields,
  };
}

// ============================================================================
// Profile Photo Security Validation (MIME + Binary Magic Bytes + Size)
// ============================================================================
export function validateProfilePhotoDataUrl(
  input: unknown
): { valid: true; dataUrl: string; mimeType: string; bytes: number } | { valid: false; error: string; code: string } {
  if (typeof input !== 'string' || !input.trim()) {
    return { valid: false, error: 'Profile photo image data is required.', code: 'PHOTO_REQUIRED' };
  }

  const trimmed = input.trim();
  const match = trimmed.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) {
    return {
      valid: false,
      error: 'Only JPEG, PNG, or WebP profile photos are allowed.',
      code: 'INVALID_PHOTO_FORMAT',
    };
  }

  const rawMime = match[1].toLowerCase();
  const normalizedMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  const base64Payload = match[2].replace(/\s+/g, '');

  let buf: Buffer;
  try {
    buf = Buffer.from(base64Payload, 'base64');
  } catch {
    return { valid: false, error: 'Invalid base64 image payload.', code: 'INVALID_PHOTO_ENCODING' };
  }

  if (buf.length === 0) {
    return { valid: false, error: 'Uploaded image file is empty.', code: 'EMPTY_PHOTO' };
  }

  if (buf.length > MAX_PROFILE_PHOTO_BYTES) {
    return {
      valid: false,
      error: 'Profile photo must be 2 MB or smaller.',
      code: 'PHOTO_TOO_LARGE',
    };
  }

  // Verify actual binary file signature (magic bytes) to prevent disguised scripts/SVGs
  const isJpeg = buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng =
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a;
  const isWebp =
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP';

  if (
    (normalizedMime === 'image/jpeg' && !isJpeg) ||
    (normalizedMime === 'image/png' && !isPng) ||
    (normalizedMime === 'image/webp' && !isWebp)
  ) {
    return {
      valid: false,
      error: 'Image file signature does not match the declared JPEG, PNG, or WebP format.',
      code: 'PHOTO_SIGNATURE_MISMATCH',
    };
  }

  return {
    valid: true,
    dataUrl: `data:${normalizedMime};base64,${base64Payload}`,
    mimeType: normalizedMime,
    bytes: buf.length,
  };
}

// ============================================================================
// Birth Details Resolution & Authentic Lahiri Ayanamsha Moon Sign Engine
// ============================================================================
export interface BirthDetailsInput {
  fullName?: string;
  gender?: 'Male' | 'Female' | 'Other' | null;
  dateOfBirth: string;
  timeOfBirth: string;
  placeOfBirth: string;
  country: string;
  state: string;
  city: string;
  latitude?: number | null;
  longitude?: number | null;
  timezone?: string | null;
}

export interface BirthChartCalculationResult {
  status: 'CALCULATED' | 'PENDING';
  reason?: string;
  latitude: number | null;
  longitude: number | null;
  timezone: string | null;
  timezoneOffset: number | null;
  moonSignRashi: string | null;
  moonSignSanskrit: string | null;
  moonSignEnglish: string | null;
  nakshatra: string | null;
  nakshatraPada: number | null;
  ascendantLagna: string | null;
  ayanamshaSystem: string | null;
  ayanamshaValueDeg: number | null;
  calculatedAt: string | null;
}

function normalizeLocationToken(val: string | undefined | null): string {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function findCuratedCityMatch(city: string, state: string, country: string, place: string): CityResult | null {
  const c = normalizeLocationToken(city);
  const s = normalizeLocationToken(state);
  const co = normalizeLocationToken(country);
  const p = normalizeLocationToken(place);

  const primaryCandidate = c || p.split(',')[0]?.trim() || '';
  if (!primaryCandidate) return null;

  // 1. Exact city + state match
  if (s) {
    const exactCityState = CURATED_CITIES.find(
      (item) =>
        normalizeLocationToken(item.name) === primaryCandidate &&
        normalizeLocationToken(item.state) === s
    );
    if (exactCityState) return exactCityState;
  }

  // 2. Exact city + country match
  if (co) {
    const exactCityCountry = CURATED_CITIES.find(
      (item) =>
        normalizeLocationToken(item.name) === primaryCandidate &&
        normalizeLocationToken(item.country) === co
    );
    if (exactCityCountry) return exactCityCountry;
  }

  // 3. Exact city name match
  const exactCity = CURATED_CITIES.find((item) => normalizeLocationToken(item.name) === primaryCandidate);
  if (exactCity) return exactCity;

  // 4. Common Indian city aliases (e.g., Delhi -> New Delhi, Bangalore -> Bengaluru, Bombay -> Mumbai, Calcutta -> Kolkata, Madras -> Chennai, Allahabad -> Prayagraj, Gurgaon -> Gurugram, Mysore -> Mysuru, Mangalore -> Mangaluru, Trivandrum -> Thiruvananthapuram, Cochin -> Kochi, Banaras/Kashi -> Varanasi)
  const aliases: Record<string, string> = {
    delhi: 'new delhi',
    bangalore: 'bengaluru',
    bombay: 'mumbai',
    calcutta: 'kolkata',
    madras: 'chennai',
    allahabad: 'prayagraj',
    gurgaon: 'gurugram',
    mysore: 'mysuru',
    mangalore: 'mangaluru',
    trivandrum: 'thiruvananthapuram',
    cochin: 'kochi',
    banaras: 'varanasi',
    kashi: 'varanasi',
    baroda: 'vadodara',
    poona: 'pune',
    benares: 'varanasi',
    calicut: 'kochi',
    gauhati: 'guwahati',
    jullundur: 'amritsar',
  };
  const aliased = aliases[primaryCandidate];
  if (aliased) {
    const foundAlias = CURATED_CITIES.find((item) => normalizeLocationToken(item.name) === aliased);
    if (foundAlias) return foundAlias;
  }

  // 5. Partial match where place includes curated city name
  if (p) {
    const inPlace = CURATED_CITIES.find((item) => p.includes(normalizeLocationToken(item.name)));
    if (inPlace) return inPlace;
  }

  return null;
}

export async function resolveBirthLocationCoordinates(input: {
  placeOfBirth?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  timezone?: string | null;
}): Promise<{ lat: number; lng: number; timezoneId: string } | null> {
  // Use explicitly supplied valid coordinates if provided
  if (
    typeof input.latitude === 'number' &&
    Number.isFinite(input.latitude) &&
    input.latitude >= -90 &&
    input.latitude <= 90 &&
    typeof input.longitude === 'number' &&
    Number.isFinite(input.longitude) &&
    input.longitude >= -180 &&
    input.longitude <= 180
  ) {
    let tz = typeof input.timezone === 'string' && input.timezone.trim() ? input.timezone.trim() : '';
    if (!tz) {
      try {
        tz = tzlookup(input.latitude, input.longitude) || 'UTC';
      } catch {
        tz = 'UTC';
      }
    }
    return { lat: Number(input.latitude.toFixed(4)), lng: Number(input.longitude.toFixed(4)), timezoneId: tz };
  }

  const city = String(input.city || '').trim();
  const state = String(input.state || '').trim();
  const country = String(input.country || '').trim();
  const place = String(input.placeOfBirth || '').trim();

  // Fast curated lookup first (zero network latency, offline-safe, exact Indian & global coordinates)
  const curated = findCuratedCityMatch(city, state, country, place);
  if (curated) {
    return {
      lat: Number(curated.lat.toFixed(4)),
      lng: Number(curated.lng.toFixed(4)),
      timezoneId: curated.timezoneId,
    };
  }

  // Fall back to existing Nominatim geocoding + tz-lookup helper in `kundliCities.ts`
  const queryParts = [city || place, state, country].filter(Boolean);
  if (queryParts.length === 0) return null;

  try {
    const results = await searchCities(queryParts.join(', '));
    if (results.length > 0) {
      const picked = results[0];
      return {
        lat: Number(picked.lat.toFixed(4)),
        lng: Number(picked.lng.toFixed(4)),
        timezoneId: picked.timezoneId,
      };
    }
  } catch {
    // Geocoding offline/timeout -> return null so caller reports PENDING cleanly without fabricating
  }

  return null;
}

/**
 * Computes genuine Vedic Moon Sign (Rashi), Nakshatra, and Ascendant (Lagna)
 * using Standard Lahiri Ayanamsha (Chitra Paksha) from actual birth date, exact
 * birth time, geographic latitude/longitude, and historical IANA timezone.
 *
 * NEVER calculates from date alone. NEVER fabricates results when inputs are missing.
 */
export async function calculateCustomerBirthChart(
  input: BirthDetailsInput
): Promise<BirthChartCalculationResult> {
  const dob = String(input.dateOfBirth || '').trim();
  const tob = String(input.timeOfBirth || '').trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    return {
      status: 'PENDING',
      reason: 'A valid Date of Birth (YYYY-MM-DD) is required for Vedic chart calculation.',
      latitude: null,
      longitude: null,
      timezone: null,
      timezoneOffset: null,
      moonSignRashi: null,
      moonSignSanskrit: null,
      moonSignEnglish: null,
      nakshatra: null,
      nakshatraPada: null,
      ascendantLagna: null,
      ayanamshaSystem: null,
      ayanamshaValueDeg: null,
      calculatedAt: null,
    };
  }

  if (!/^\d{1,2}:\d{2}(:\d{2})?$/.test(tob)) {
    return {
      status: 'PENDING',
      reason: 'Exact Time of Birth (HH:MM) is required to calculate Vedic Moon Sign (Rashi) accurately.',
      latitude: null,
      longitude: null,
      timezone: null,
      timezoneOffset: null,
      moonSignRashi: null,
      moonSignSanskrit: null,
      moonSignEnglish: null,
      nakshatra: null,
      nakshatraPada: null,
      ascendantLagna: null,
      ayanamshaSystem: null,
      ayanamshaValueDeg: null,
      calculatedAt: null,
    };
  }

  const coords = await resolveBirthLocationCoordinates({
    placeOfBirth: input.placeOfBirth,
    city: input.city,
    state: input.state,
    country: input.country,
    latitude: input.latitude,
    longitude: input.longitude,
    timezone: input.timezone,
  });

  if (!coords) {
    return {
      status: 'PENDING',
      reason: 'Unable to determine latitude, longitude, and timezone for the entered birth place. Please select a recognized city.',
      latitude: null,
      longitude: null,
      timezone: null,
      timezoneOffset: null,
      moonSignRashi: null,
      moonSignSanskrit: null,
      moonSignEnglish: null,
      nakshatra: null,
      nakshatraPada: null,
      ascendantLagna: null,
      ayanamshaSystem: null,
      ayanamshaValueDeg: null,
      calculatedAt: null,
    };
  }

  try {
    const normalizedTob = tob.length === 4 ? `0${tob}` : tob;
    const { timeInfo } = resolveHistoricalBirthTime(
      dob,
      normalizedTob,
      coords.lat,
      coords.lng,
      coords.timezoneId
    );

    const genderMapped =
      input.gender === 'Male' ? 'male' : input.gender === 'Female' ? 'female' : 'other';

    const report = calculateKundli({
      fullName: input.fullName?.trim() || 'Customer',
      gender: genderMapped,
      dob,
      tob: normalizedTob,
      timeUnknown: false,
      place: input.placeOfBirth || input.city,
      state: input.state || undefined,
      country: input.country || undefined,
      lat: coords.lat,
      lng: coords.lng,
      timezone: timeInfo.utcOffsetHours,
      timezoneId: timeInfo.ianaTimezone,
      language: 'en',
    });

    const moonPlanet = report.planetaryPositions.find((p) => p.name === 'Moon');
    if (!moonPlanet || typeof moonPlanet.signIndex !== 'number') {
      return {
        status: 'PENDING',
        reason: 'Astronomical lunar longitude could not be computed for the provided parameters.',
        latitude: coords.lat,
        longitude: coords.lng,
        timezone: timeInfo.ianaTimezone,
        timezoneOffset: timeInfo.utcOffsetHours,
        moonSignRashi: null,
        moonSignSanskrit: null,
        moonSignEnglish: null,
        nakshatra: null,
        nakshatraPada: null,
        ascendantLagna: null,
        ayanamshaSystem: null,
        ayanamshaValueDeg: null,
        calculatedAt: null,
      };
    }

    const rashiMeta = VEDIC_RASHI_LIST[moonPlanet.signIndex] || VEDIC_RASHI_LIST[0];
    const ascIdx = report.ascendant.signIndex;
    const ascMeta = typeof ascIdx === 'number' && ascIdx >= 0 && ascIdx < 12 ? VEDIC_RASHI_LIST[ascIdx] : null;
    const ayanamshaNumeric =
      typeof report.metadata?.lahiriAyanamshaDeg === 'number'
        ? Number(report.metadata.lahiriAyanamshaDeg.toFixed(4))
        : null;

    return {
      status: 'CALCULATED',
      latitude: coords.lat,
      longitude: coords.lng,
      timezone: timeInfo.ianaTimezone,
      timezoneOffset: timeInfo.utcOffsetHours,
      moonSignRashi: rashiMeta.full,
      moonSignSanskrit: rashiMeta.sanskrit,
      moonSignEnglish: rashiMeta.english,
      nakshatra: moonPlanet.nakshatra,
      nakshatraPada: moonPlanet.pada,
      ascendantLagna: ascMeta ? ascMeta.full : report.ascendant.available ? report.ascendant.sign : null,
      ayanamshaSystem: 'Standard Lahiri (Chitra Paksha)',
      ayanamshaValueDeg: ayanamshaNumeric,
      calculatedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      status: 'PENDING',
      reason: err instanceof Error ? err.message : 'Birth chart calculation is pending.',
      latitude: coords.lat,
      longitude: coords.lng,
      timezone: coords.timezoneId,
      timezoneOffset: null,
      moonSignRashi: null,
      moonSignSanskrit: null,
      moonSignEnglish: null,
      nakshatra: null,
      nakshatraPada: null,
      ascendantLagna: null,
      ayanamshaSystem: null,
      ayanamshaValueDeg: null,
      calculatedAt: null,
    };
  }
}

// ============================================================================
// Address Validation & Formatting
// ============================================================================
export interface CustomerAddressDto {
  id: string;
  fullName: string;
  mobile: string;
  houseFlatBuilding: string;
  streetArea: string;
  landmark: string;
  country: string;
  state: string;
  city: string;
  pinCode: string;
  addressType: 'Home' | 'Office' | 'Other';
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export function serializeCustomerAddress(addr: ICustomerAddress): CustomerAddressDto {
  return {
    id: addr.id,
    fullName: addr.full_name,
    mobile: addr.mobile,
    houseFlatBuilding: addr.house_flat_building,
    streetArea: addr.street_area,
    landmark: addr.landmark || '',
    country: addr.country,
    state: addr.state,
    city: addr.city,
    pinCode: addr.pin_code,
    addressType: addr.address_type,
    isDefault: Boolean(addr.is_default),
    createdAt: addr.created_at,
    updatedAt: addr.updated_at,
  };
}

export function formatAddressSingleLine(addr: ICustomerAddress): string {
  return [
    addr.house_flat_building,
    addr.street_area,
    addr.landmark ? `Near ${addr.landmark}` : '',
    addr.city,
    addr.state,
    addr.pin_code,
    addr.country,
  ]
    .filter((part) => Boolean(part && part.trim()))
    .join(', ');
}

export function validateCustomerAddressInput(
  body: Record<string, unknown>
):
  | {
      valid: true;
      data: {
        full_name: string;
        mobile: string;
        house_flat_building: string;
        street_area: string;
        landmark: string | null;
        country: string;
        state: string;
        city: string;
        pin_code: string;
        address_type: 'Home' | 'Office' | 'Other';
        is_default: boolean;
      };
    }
  | { valid: false; error: string; code: string } {
  const fullName = normalizeFullName(body.fullName);
  if (!fullName) {
    return { valid: false, error: 'Recipient Full Name is required (2–100 characters).', code: 'INVALID_FULL_NAME' };
  }

  const mobile = normalizeIndianMobile(body.mobile);
  if (!mobile) {
    return { valid: false, error: 'Please enter a valid 10-digit mobile number.', code: 'INVALID_MOBILE' };
  }

  const houseFlatBuilding = String(body.houseFlatBuilding || '').trim();
  if (houseFlatBuilding.length < 2 || houseFlatBuilding.length > 140) {
    return { valid: false, error: 'House / Flat / Building is required (2–140 characters).', code: 'INVALID_HOUSE' };
  }

  const streetArea = String(body.streetArea || '').trim();
  if (streetArea.length < 2 || streetArea.length > 160) {
    return { valid: false, error: 'Street / Area is required (2–160 characters).', code: 'INVALID_STREET' };
  }

  const landmarkRaw = String(body.landmark || '').trim();
  if (landmarkRaw.length > 120) {
    return { valid: false, error: 'Landmark must be 120 characters or fewer.', code: 'INVALID_LANDMARK' };
  }

  const country = String(body.country || 'India').trim();
  if (country.length < 2 || country.length > 80) {
    return { valid: false, error: 'Country is required.', code: 'INVALID_COUNTRY' };
  }

  const state = String(body.state || '').trim();
  if (state.length < 2 || state.length > 80) {
    return { valid: false, error: 'State is required.', code: 'INVALID_STATE' };
  }

  const city = String(body.city || '').trim();
  if (city.length < 2 || city.length > 80) {
    return { valid: false, error: 'City is required.', code: 'INVALID_CITY' };
  }

  const pinCode = String(body.pinCode || '').trim();
  const isIndia = country.toLowerCase() === 'india';
  if (isIndia ? !/^\d{6}$/.test(pinCode) : !/^[A-Za-z0-9\-\s]{3,12}$/.test(pinCode)) {
    return {
      valid: false,
      error: isIndia ? 'Please enter a valid 6-digit Indian PIN Code.' : 'Please enter a valid postal / PIN code.',
      code: 'INVALID_PIN_CODE',
    };
  }

  const rawType = String(body.addressType || 'Home').trim();
  const addressType = (ALLOWED_ADDRESS_TYPES as readonly string[]).includes(rawType)
    ? (rawType as 'Home' | 'Office' | 'Other')
    : 'Home';

  return {
    valid: true,
    data: {
      full_name: fullName,
      mobile,
      house_flat_building: houseFlatBuilding,
      street_area: streetArea,
      landmark: landmarkRaw || null,
      country,
      state,
      city,
      pin_code: pinCode,
      address_type: addressType,
      is_default: Boolean(body.isDefault),
    },
  };
}

// ============================================================================
// Serializers for Consultations, Orders & Wallet
// ============================================================================
export interface CustomerConsultationDto {
  id: string;
  customerId: string;
  customerName: string;
  astrologerId: string;
  astrologerName: string;
  astrologerPhoto: string;
  astrologerTitle: string;
  type: 'chat' | 'audio' | 'video';
  bookingDate: string;
  scheduledDate: string;
  scheduledTimeSlot: string;
  durationMinutes: number;
  amount: number;
  bookingStatus: string;
  paymentStatus: string;
  birthDetails: Record<string, unknown> | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export function serializeCustomerConsultation(doc: IConsultation): CustomerConsultationDto {
  return {
    id: doc.id,
    customerId: doc.customer_id,
    customerName: doc.customer_name,
    astrologerId: doc.astrologer_id,
    astrologerName: doc.astrologer_name,
    astrologerPhoto: doc.astrologer_photo || '',
    astrologerTitle: doc.astrologer_title || 'Vedic Astrologer',
    type: doc.type,
    bookingDate: doc.created_at,
    scheduledDate: doc.scheduled_date,
    scheduledTimeSlot: doc.scheduled_time_slot,
    durationMinutes: Number(doc.duration_minutes) || 0,
    amount: Number(doc.fee) || 0,
    bookingStatus: doc.status,
    paymentStatus: doc.payment_status || (doc.status === 'completed' || doc.status === 'scheduled' ? 'Paid' : 'Pending'),
    birthDetails: doc.birth_details ?? null,
    notes: doc.notes ?? null,
    createdAt: doc.created_at,
    updatedAt: doc.updated_at,
  };
}

export interface CustomerOrderItemDto {
  id: string;
  productId: string;
  name: string;
  category: string;
  price: number;
  photoUrl: string;
  quantity: number;
  selectedOption?: string;
}

export interface CustomerOrderDto {
  id: string;
  customerId: string;
  storeType: 'gifts' | 'astrology';
  orderDate: string;
  trackingNumber: string;
  items: CustomerOrderItemDto[];
  totalQuantity: number;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  paymentStatus: string;
  orderStatus: string;
  deliveryStatus: string;
  shippingCarrier: string;
  estimatedDelivery: string;
  recipientName: string;
  recipientPhone: string;
  deliveryAddress: string;
  deliveryAddressId: string | null;
  statusTimeline: IOrderTimelineStep[];
  createdAt: string;
  updatedAt: string;
}

function buildDefaultOrderTimeline(doc: IOrder): IOrderTimelineStep[] {
  if (Array.isArray(doc.status_timeline) && doc.status_timeline.length > 0) {
    return doc.status_timeline;
  }
  const steps: IOrderTimelineStep[] = [
    {
      status: 'Order Placed',
      timestamp: doc.created_at,
      note: 'Order received and verified by ASTRO MILAAN Store.',
    },
  ];
  if (doc.order_status === 'Processing' || doc.order_status === 'Shipped' || doc.order_status === 'Delivered') {
    steps.push({
      status: 'Processing & Vedic Quality Check',
      timestamp: doc.updated_at || doc.created_at,
      note: 'Order is being prepared and packed for dispatch.',
    });
  }
  if (doc.order_status === 'Shipped' || doc.order_status === 'Delivered') {
    steps.push({
      status: 'Shipped',
      timestamp: doc.updated_at || doc.created_at,
      note: `Dispatched via ${doc.shipping_carrier || 'ASTRO MILAAN Insured Logistics'} (${doc.tracking_number}).`,
    });
  }
  if (doc.order_status === 'Delivered') {
    steps.push({
      status: 'Delivered',
      timestamp: doc.updated_at || doc.created_at,
      note: 'Package delivered to the customer address.',
    });
  }
  if (doc.order_status === 'Cancelled' || doc.order_status === 'Returned') {
    steps.push({
      status: doc.order_status,
      timestamp: doc.updated_at || doc.created_at,
      note: `Order marked as ${doc.order_status}.`,
    });
  }
  return steps;
}

export function serializeCustomerOrder(doc: IOrder): CustomerOrderDto {
  const rawItems = Array.isArray(doc.items) ? doc.items : [];
  const items: CustomerOrderItemDto[] = rawItems.map((entry: any, idx: number) => {
    const prod = entry?.product && typeof entry.product === 'object' ? entry.product : entry;
    return {
      id: String(entry?.id || `item_${idx}`),
      productId: String(prod?.id || entry?.productId || ''),
      name: String(prod?.name || entry?.name || 'ASTRO MILAAN Product'),
      category: String(prod?.category || 'Astrology Store'),
      price: Number(prod?.price ?? entry?.price ?? 0),
      photoUrl: String(prod?.photoUrl || prod?.photo_url || entry?.photoUrl || ''),
      quantity: Math.max(1, Number(entry?.quantity ?? 1)),
      selectedOption: entry?.selectedOption ? String(entry.selectedOption) : undefined,
    };
  });

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const deliveryStatus =
    doc.delivery_status ||
    (doc.order_status === 'Delivered'
      ? 'Delivered'
      : doc.order_status === 'Shipped'
        ? 'In Transit'
        : doc.order_status === 'Cancelled'
          ? 'Cancelled'
          : doc.order_status === 'Returned'
            ? 'Returned'
            : 'Preparing Dispatch');

  return {
    id: doc.id,
    customerId: doc.customer_id,
    storeType: doc.store_type,
    orderDate: doc.created_at,
    trackingNumber: doc.tracking_number,
    items,
    totalQuantity,
    subtotal: Number(doc.subtotal) || 0,
    discountAmount: Number(doc.discount_amount) || 0,
    shippingFee: Number(doc.shipping_fee) || 0,
    totalAmount: Number(doc.total_amount) || 0,
    paymentStatus: doc.payment_status || 'Paid',
    orderStatus: doc.order_status,
    deliveryStatus,
    shippingCarrier: doc.shipping_carrier || 'ASTRO MILAAN Insured Logistics',
    estimatedDelivery: doc.estimated_delivery || '4–5 Business Days',
    recipientName: doc.customer_name,
    recipientPhone: doc.customer_phone,
    deliveryAddress: doc.delivery_address,
    deliveryAddressId: doc.delivery_address_id ?? null,
    statusTimeline: buildDefaultOrderTimeline(doc),
    createdAt: doc.created_at,
    updatedAt: doc.updated_at,
  };
}

export interface WalletTransactionDto {
  id: string;
  date: string;
  description: string;
  type: 'credit' | 'debit';
  amount: number;
  status: 'completed' | 'pending' | 'failed' | 'cancelled' | 'reversed';
  referenceId: string | null;
}

export interface CustomerWalletSummaryDto {
  availableBalance: number;
  totalAmountAdded: number;
  totalAmountUsed: number;
  currency: 'INR';
  transactions: WalletTransactionDto[];
}

export function buildWalletSummary(
  availableBalance: number,
  txDocs: IWalletTransaction[]
): CustomerWalletSummaryDto {
  const sorted = [...txDocs].sort((a, b) => b.created_at.localeCompare(a.created_at));
  let totalAdded = 0;
  let totalUsed = 0;

  for (const tx of sorted) {
    if (tx.status === 'completed') {
      if (tx.type === 'credit') totalAdded += Number(tx.amount) || 0;
      if (tx.type === 'debit') totalUsed += Number(tx.amount) || 0;
    }
  }

  return {
    availableBalance: Math.max(0, Number(availableBalance) || 0),
    totalAmountAdded: Math.round(totalAdded * 100) / 100,
    totalAmountUsed: Math.round(totalUsed * 100) / 100,
    currency: 'INR',
    transactions: sorted.map((tx) => ({
      id: tx.id,
      date: tx.created_at,
      description: tx.description,
      type: tx.type,
      amount: Number(tx.amount) || 0,
      status: tx.status,
      referenceId: tx.reference_id ?? null,
    })),
  };
}

// ============================================================================
// Customer Portal Store Interface & MongoDB Atlas Implementation
// ============================================================================
export interface CustomerPortalStore {
  updateCustomerFields: (customerId: string, patch: Partial<ICustomerUser>) => Promise<ICustomerUser | null>;
  listConsultationsForCustomer: (customerId: string) => Promise<IConsultation[]>;
  findConsultationForCustomer: (customerId: string, consultationId: string) => Promise<IConsultation | null>;
  createConsultationForCustomer: (doc: IConsultation) => Promise<IConsultation>;
  findAstrologerSummaryById: (astrologerId: string) => Promise<{ id: string; name: string; photo_url: string; title: string } | null>;
  listOrdersForCustomer: (customerId: string) => Promise<IOrder[]>;
  findOrderForCustomer: (customerId: string, orderId: string) => Promise<IOrder | null>;
  createOrderForCustomer: (doc: IOrder) => Promise<IOrder>;
  findProductById: (productId: string) => Promise<{
    id: string;
    store_type: 'gifts' | 'astrology';
    name: string;
    category: string;
    price: number;
    photo_url: string;
  } | null>;
  listWalletTransactionsForCustomer: (customerId: string) => Promise<IWalletTransaction[]>;
}

export const mongoCustomerPortalStore: CustomerPortalStore = {
  async updateCustomerFields(customerId: string, patch: Partial<ICustomerUser>) {
    return CustomerUserModel.findOneAndUpdate(
      { id: customerId },
      { $set: patch },
      { new: true }
    )
      .select('-_id')
      .lean();
  },

  async listConsultationsForCustomer(customerId: string) {
    return ConsultationModel.find({ customer_id: customerId })
      .sort({ created_at: -1, scheduled_date: -1 })
      .select('-_id')
      .lean();
  },

  async findConsultationForCustomer(customerId: string, consultationId: string) {
    return ConsultationModel.findOne({ id: consultationId, customer_id: customerId })
      .select('-_id')
      .lean();
  },

  async createConsultationForCustomer(doc: IConsultation) {
    const created = await ConsultationModel.create(doc);
    const plain = created.toObject();
    delete (plain as any)._id;
    return plain;
  },

  async findAstrologerSummaryById(astrologerId: string) {
    const a = await AstrologerModel.findOne({ id: astrologerId })
      .select('id name photo_url title -_id')
      .lean();
    return a || null;
  },

  async listOrdersForCustomer(customerId: string) {
    return OrderModel.find({ customer_id: customerId })
      .sort({ created_at: -1 })
      .select('-_id')
      .lean();
  },

  async findOrderForCustomer(customerId: string, orderId: string) {
    return OrderModel.findOne({ id: orderId, customer_id: customerId })
      .select('-_id')
      .lean();
  },

  async createOrderForCustomer(doc: IOrder) {
    const created = await OrderModel.create(doc);
    const plain = created.toObject();
    delete (plain as any)._id;
    return plain;
  },

  async findProductById(productId: string) {
    const p = await ProductModel.findOne({ id: productId })
      .select('id store_type name category price photo_url -_id')
      .lean();
    return p || null;
  },

  async listWalletTransactionsForCustomer(customerId: string) {
    return WalletTransactionModel.find({ customer_id: customerId })
      .sort({ created_at: -1 })
      .select('-_id')
      .lean();
  },
};

export function createAddressId(): string {
  return `addr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
}

export function normalizeAddressesSingleDefault(addresses: ICustomerAddress[]): ICustomerAddress[] {
  if (addresses.length === 0) return [];
  const defaultIdx = addresses.findIndex((a) => a.is_default);
  const chosenIdx = defaultIdx >= 0 ? defaultIdx : 0;
  return addresses.map((a, idx) => ({
    ...a,
    is_default: idx === chosenIdx,
  }));
}

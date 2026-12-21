/**
 * ASTRO MILAAN — Shared State-Aware & Disambiguated Panchang Location Resolver
 *
 * Used by Today Panchang (`/api/panchang`, `/api/panchang/cities`, `/api/panchang/festivals`)
 * and Rahu Kaal (`/api/rahu-kaal`) so both modules share identical, verified city & state resolution:
 *  - Supports exact coordinates (`lat` + `lng` + optional IANA `tz`).
 *  - Supports `city` + optional `state` (and comma-separated `"City, State, Country"`).
 *  - Distinguishes same-name cities in different states/countries (e.g., Aurangabad MH vs Bihar,
 *    Bilaspur CG vs HP, Hyderabad Telangana vs Sindh, Salem TN vs Oregon).
 *  - Supports state-only queries using an explicit representative city with `isStateEstimate: true`
 *    and a clear precision disclosure note.
 *  - Rejects unknown cities, ambiguous same-name cities without state, and mismatched city+state
 *    combinations cleanly with a descriptive error (NEVER silently falls back to Delhi).
 */

import { Request } from 'express';
import { CURATED_CITIES } from './kundliCities';
import { DEFAULT_PANCHANG_CITY, MAJOR_PANCHANG_CITIES } from '../../src/data/panchangCities';
import {
  DISAMBIGUATED_RAHU_KAAL_CITIES,
  RahuKaalLocationEntry,
  findIndianStateRepresentative,
  normalizeLocationToken,
  normalizeStateName,
} from '../../src/data/rahuKaalLocations';
import { isValidIanaTimezone, resolveIanaTimezone } from '../../src/utils/kundli/timezone';

const UNSAFE_QUERY_CHARS = /[\$\{\}\[\]\x00-\x1f]/;

export const PANCHANG_CITY_ALIASES: Record<string, string> = {
  bangalore: 'bengaluru',
  bombay: 'mumbai',
  calcutta: 'kolkata',
  madras: 'chennai',
  benares: 'varanasi',
  banaras: 'varanasi',
  kashi: 'varanasi',
  'new delhi': 'delhi',
  trivandrum: 'thiruvananthapuram',
  cochin: 'kochi',
  allahabad: 'prayagraj',
  gurgaon: 'gurugram',
  mysore: 'mysuru',
  mangalore: 'mangaluru',
  vizag: 'visakhapatnam',
  pondicherry: 'puducherry',
  'chhatrapati sambhajinagar': 'aurangabad',
};

/**
 * Unified deduplicated city catalog combining Major Panchang Cities, Disambiguated same-name &
 * regional Indian cities (including Jalandhar, Patiala, Amritsar, Chennai, Bengaluru, etc.),
 * and Curated Global/Indian Cities.
 */
export const UNIFIED_PANCHANG_CITY_CATALOG: readonly RahuKaalLocationEntry[] = (() => {
  const merged: RahuKaalLocationEntry[] = [];
  const seen = new Set<string>();

  const pushUnique = (entry: RahuKaalLocationEntry) => {
    const canonicalName = PANCHANG_CITY_ALIASES[normalizeLocationToken(entry.name)] ?? normalizeLocationToken(entry.name);
    const key = `${canonicalName}|${normalizeStateName(entry.state)}|${normalizeLocationToken(entry.country)}`;
    if (seen.has(key)) return;
    seen.add(key);
    merged.push(entry);
  };

  for (const c of MAJOR_PANCHANG_CITIES) {
    pushUnique({
      name: c.name,
      state: c.state,
      country: c.country,
      lat: c.lat,
      lng: c.lng,
      timezoneId: c.timezoneId,
    });
  }
  for (const c of DISAMBIGUATED_RAHU_KAAL_CITIES) {
    pushUnique(c);
  }
  for (const c of CURATED_CITIES) {
    pushUnique({
      name: c.name === 'New Delhi' ? 'Delhi' : c.name,
      state: c.state,
      country: c.country,
      lat: c.lat,
      lng: c.lng,
      timezoneId: c.timezoneId,
    });
  }

  return merged;
})();

export function readSafeQueryString(val: unknown, label: string, maxLen = 100): string | undefined {
  if (val === undefined) return undefined;
  if (typeof val !== 'string') {
    throw new Error(`Invalid ${label} parameter. Expected a plain text string.`);
  }
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  if (UNSAFE_QUERY_CHARS.test(trimmed)) {
    throw new Error(`Invalid characters detected in ${label} parameter.`);
  }
  return trimmed.slice(0, maxLen);
}

export function readStrictOptionalNumber(val: unknown, label: string, min: number, max: number): number | undefined {
  if (val === undefined) return undefined;
  if (typeof val !== 'string' && typeof val !== 'number') {
    throw new Error(`Invalid ${label} parameter.`);
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed || !/^[+-]?(\d+\.?\d*|\.\d+)$/.test(trimmed)) {
      throw new Error(`${label} must be a valid finite number between ${min} and ${max}.`);
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
      throw new Error(`${label} must be a valid finite number between ${min} and ${max}.`);
    }
    return parsed;
  }
  if (!Number.isFinite(val) || val < min || val > max) {
    throw new Error(`${label} must be a valid finite number between ${min} and ${max}.`);
  }
  return val;
}

export function matchUnifiedCatalogCities(
  cityQuery: string,
  stateFilter?: string,
  countryFilter?: string
): RahuKaalLocationEntry[] {
  const rawToken = normalizeLocationToken(cityQuery);
  if (!rawToken) return [];
  const aliasedToken = PANCHANG_CITY_ALIASES[rawToken] ?? rawToken;
  const targetState = stateFilter ? normalizeStateName(stateFilter) : '';
  const targetCountry = countryFilter ? normalizeLocationToken(countryFilter) : '';

  return UNIFIED_PANCHANG_CITY_CATALOG.filter((entry) => {
    const entryToken = normalizeLocationToken(entry.name);
    const entryAliased = PANCHANG_CITY_ALIASES[entryToken] ?? entryToken;
    const nameMatches = entryToken === rawToken || entryToken === aliasedToken || entryAliased === aliasedToken;
    if (!nameMatches) return false;

    if (targetState) {
      const entryState = normalizeStateName(entry.state);
      if (entryState !== targetState && !entryState.includes(targetState) && !targetState.includes(entryState)) {
        return false;
      }
    }

    if (targetCountry) {
      const entryCountry = normalizeLocationToken(entry.country);
      if (entryCountry !== targetCountry && !entryCountry.includes(targetCountry)) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Searches the unified curated + disambiguated catalog by partial city/state/country text
 * and optional explicit state filter.
 */
export function searchUnifiedCatalogCities(
  query: string,
  stateFilter?: string,
  limit = 16
): Array<RahuKaalLocationEntry & { source: 'curated' }> {
  const stateNorm = stateFilter ? normalizeStateName(stateFilter) : '';
  const raw = query.trim().toLowerCase();
  const segments = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const namePart = segments[0] ?? '';
  const inlineStateNorm = segments.length >= 2 ? normalizeStateName(segments[1]) : '';
  const effectiveStateNorm = stateNorm || inlineStateNorm;

  const filtered = UNIFIED_PANCHANG_CITY_CATALOG.filter((entry) => {
    if (effectiveStateNorm) {
      const entryState = normalizeStateName(entry.state);
      if (
        entryState !== effectiveStateNorm &&
        !entryState.includes(effectiveStateNorm) &&
        !effectiveStateNorm.includes(entryState)
      ) {
        return false;
      }
    }
    if (!namePart) return true;
    const aliased = PANCHANG_CITY_ALIASES[normalizeLocationToken(namePart)] ?? namePart;
    const hay = `${entry.name} ${entry.state} ${entry.country}`.toLowerCase();
    return (
      entry.name.toLowerCase().includes(namePart) ||
      entry.name.toLowerCase().includes(aliased) ||
      (!effectiveStateNorm && hay.includes(namePart))
    );
  });

  // Sort exact/prefix city name matches first
  filtered.sort((a, b) => {
    if (!namePart) return a.name.localeCompare(b.name);
    const aName = a.name.toLowerCase();
    const bName = b.name.toLowerCase();
    const aExact = aName === namePart ? 0 : aName.startsWith(namePart) ? 1 : 2;
    const bExact = bName === namePart ? 0 : bName.startsWith(namePart) ? 1 : 2;
    if (aExact !== bExact) return aExact - bExact;
    return aName.localeCompare(bName);
  });

  return filtered.slice(0, limit).map((c) => ({ ...c, source: 'curated' as const }));
}

export interface ResolvedPanchangLocation {
  city: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezoneId: string;
  isStateEstimate?: boolean;
  locationPrecisionNote?: string;
}

export function resolveValidatedPanchangLocation(query: Request['query']): ResolvedPanchangLocation {
  const cityRaw = readSafeQueryString(query.city, 'city', 120);
  const locationRaw = readSafeQueryString(query.location, 'location', 120);
  const cityParam = cityRaw ?? locationRaw;
  const stateParam = readSafeQueryString(query.state, 'state', 100);
  const countryParam = readSafeQueryString(query.country, 'country', 100);

  const latParam =
    readStrictOptionalNumber(query.lat, 'Latitude', -90, 90) ??
    readStrictOptionalNumber(query.latitude, 'Latitude', -90, 90);
  const lngParam =
    readStrictOptionalNumber(query.lng, 'Longitude', -180, 180) ??
    readStrictOptionalNumber(query.longitude, 'Longitude', -180, 180);

  const tzParam =
    readSafeQueryString(query.tz, 'tz', 64) ??
    readSafeQueryString(query.timezone, 'timezone', 64) ??
    readSafeQueryString(query.timezoneId, 'timezoneId', 64);

  if ((latParam !== undefined && lngParam === undefined) || (latParam === undefined && lngParam !== undefined)) {
    throw new Error('Both latitude (lat) and longitude (lng) must be provided together.');
  }

  if (tzParam && !isValidIanaTimezone(tzParam)) {
    throw new Error(`Invalid IANA timezone: "${tzParam}".`);
  }

  // Case 1: Explicit lat & lng coordinates provided -> calculate from those exact coordinates
  if (latParam !== undefined && lngParam !== undefined) {
    const timezoneId = tzParam ?? resolveIanaTimezone(latParam, lngParam);
    return {
      city: cityParam ?? DEFAULT_PANCHANG_CITY.name,
      state: stateParam ?? '',
      country: countryParam ?? '',
      lat: latParam,
      lng: lngParam,
      timezoneId,
    };
  }

  // Case 2: City/location string provided without explicit coordinates -> state-aware catalog lookup
  if (cityParam) {
    const segments = cityParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const primaryCity = segments[0] ?? cityParam;
    const inferredState = stateParam ?? (segments.length >= 2 ? segments[1] : undefined);
    const inferredCountry = countryParam ?? (segments.length >= 3 ? segments[2] : undefined);

    if (inferredState) {
      const exactMatches = matchUnifiedCatalogCities(primaryCity, inferredState, inferredCountry);
      if (exactMatches.length > 0) {
        const picked = exactMatches[0];
        return {
          city: picked.name,
          state: picked.state,
          country: picked.country,
          lat: picked.lat,
          lng: picked.lng,
          timezoneId: tzParam ?? picked.timezoneId,
        };
      }

      const otherStateMatches = matchUnifiedCatalogCities(primaryCity);
      if (otherStateMatches.length > 0) {
        const availableStates = otherStateMatches.map((m) => `${m.state}, ${m.country}`).join('; ');
        throw new Error(
          `City "${primaryCity}" was not found in "${inferredState}". Supported locations for "${primaryCity}": ${availableStates}.`
        );
      }
    } else {
      const matches = matchUnifiedCatalogCities(primaryCity, undefined, inferredCountry);
      if (matches.length === 1) {
        const picked = matches[0];
        return {
          city: picked.name,
          state: picked.state,
          country: picked.country,
          lat: picked.lat,
          lng: picked.lng,
          timezoneId: tzParam ?? picked.timezoneId,
        };
      }
      if (matches.length > 1) {
        const majorMatch = matches.find((m) =>
          MAJOR_PANCHANG_CITIES.some(
            (mc) =>
              normalizeLocationToken(mc.name) === normalizeLocationToken(m.name) &&
              normalizeStateName(mc.state) === normalizeStateName(m.state)
          )
        );
        if (majorMatch) {
          return {
            city: majorMatch.name,
            state: majorMatch.state,
            country: majorMatch.country,
            lat: majorMatch.lat,
            lng: majorMatch.lng,
            timezoneId: tzParam ?? majorMatch.timezoneId,
          };
        }
        const stateList = matches.map((m) => `${m.name}, ${m.state}`).join(' or ');
        throw new Error(
          `Multiple cities named "${primaryCity}" exist (${stateList}). Please include the state or select the exact city from suggestions.`
        );
      }
    }

    // If an Indian State name was entered as the location string, return explicit state-level estimate
    const stateRep = findIndianStateRepresentative(cityParam);
    if (stateRep) {
      return {
        city: stateRep.representativeCity,
        state: stateRep.state,
        country: stateRep.country,
        lat: stateRep.lat,
        lng: stateRep.lng,
        timezoneId: tzParam ?? stateRep.timezoneId,
        isStateEstimate: true,
        locationPrecisionNote: `State-level estimate for ${stateRep.state} based on ${stateRep.representativeCity} (${stateRep.lat.toFixed(4)}°N, ${stateRep.lng.toFixed(4)}°E). Select your exact city for minute-accurate timings.`,
      };
    }

    throw new Error(
      `Unknown city "${cityParam}". Please choose a supported city from suggestions or provide valid latitude and longitude coordinates.`
    );
  }

  // Case 3: State-only query (e.g., ?state=Rajasthan without city/coords) -> explicit representative estimate
  if (stateParam) {
    const stateRep = findIndianStateRepresentative(stateParam);
    if (!stateRep) {
      throw new Error(
        `Unknown state "${stateParam}". Please select a supported state or city from suggestions.`
      );
    }
    return {
      city: stateRep.representativeCity,
      state: stateRep.state,
      country: stateRep.country,
      lat: stateRep.lat,
      lng: stateRep.lng,
      timezoneId: tzParam ?? stateRep.timezoneId,
      isStateEstimate: true,
      locationPrecisionNote: `State-level estimate for ${stateRep.state} based on ${stateRep.representativeCity} (${stateRep.lat.toFixed(4)}°N, ${stateRep.lng.toFixed(4)}°E). Select your exact city for minute-accurate timings.`,
    };
  }

  // Case 4: No location parameters provided -> default Delhi, India
  return {
    city: DEFAULT_PANCHANG_CITY.name,
    state: DEFAULT_PANCHANG_CITY.state,
    country: DEFAULT_PANCHANG_CITY.country,
    lat: DEFAULT_PANCHANG_CITY.lat,
    lng: DEFAULT_PANCHANG_CITY.lng,
    timezoneId: tzParam ?? DEFAULT_PANCHANG_CITY.timezoneId,
  };
}

/**
 * ASTRO MILAAN — Automatic Rahu Kaal Backend API Routes
 *
 * Endpoint:
 *   GET /api/rahu-kaal - Automatic Rahu Kaal, Live Status, Sun/Moon Timings,
 *                        Today's Panchang Summary, 7 Ashubha Muhurats & Abhijeet Muhurat
 *
 * Location Resolution Rules:
 *   - Supports exact coordinates (lat + lng + optional IANA tz).
 *   - Supports city + optional state (including comma-separated "City, State, Country").
 *   - Distinguishes same-name cities in different states (e.g., Aurangabad in Maharashtra vs Bihar;
 *     Hyderabad in Telangana vs Sindh; Bilaspur in Chhattisgarh vs Himachal Pradesh).
 *   - Supports state-only queries using an explicit representative capital with `isStateEstimate: true`
 *     and a clear precision disclosure note.
 *   - Rejects unknown cities or mismatched city+state combinations cleanly with HTTP 400
 *     (NEVER silently falls back to Delhi or retains stale coordinates).
 *
 * Security & Input Validation:
 *   - Primitive string query parameters only (rejects arrays, objects, NoSQL operators)
 *   - Strict numeric parsing for latitude [-90, 90] and longitude [-180, 180]
 *   - Strict YYYY-MM-DD calendar date validation (1800–2200)
 *   - Strict IANA timezone validation
 */

import { Router, Request, Response } from 'express';
import { createRateLimiter } from './kundliRoutes';
import { CURATED_CITIES } from '../utils/kundliCities';
import {
  DEFAULT_PANCHANG_CITY,
  MAJOR_PANCHANG_CITIES,
} from '../../src/data/panchangCities';
import {
  DISAMBIGUATED_RAHU_KAAL_CITIES,
  RahuKaalLocationEntry,
  findIndianStateRepresentative,
  normalizeLocationToken,
  normalizeStateName,
} from '../../src/data/rahuKaalLocations';
import {
  getLocalDateStringInZone,
  isValidIsoDate,
} from '../../src/utils/panchang/panchangEngine';
import { calculateRahuKaal } from '../../src/utils/panchang/rahuKaalEngine';
import {
  isValidIanaTimezone,
  resolveIanaTimezone,
} from '../../src/utils/kundli/timezone';
import {
  buildRahuKaalCacheKey,
  getCachedRahuKaal,
  storeCachedRahuKaal,
} from '../utils/panchangCache';

export const rahuKaalRouter = Router();

const UNSAFE_QUERY_CHARS = /[\$\{\}\[\]\x00-\x1f]/;

const CITY_ALIASES: Record<string, string> = {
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
 * Unified deduplicated city catalog combining Major Panchang Cities, Curated Cities,
 * and Disambiguated same-name/regional cities (deduplicated by name+state).
 */
const UNIFIED_CITY_CATALOG: readonly RahuKaalLocationEntry[] = (() => {
  const merged: RahuKaalLocationEntry[] = [];
  const seen = new Set<string>();

  const pushUnique = (entry: RahuKaalLocationEntry) => {
    const canonicalName = CITY_ALIASES[normalizeLocationToken(entry.name)] ?? normalizeLocationToken(entry.name);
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

function readSafeQueryString(val: unknown, label: string, maxLen = 100): string | undefined {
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

function readStrictOptionalNumber(val: unknown, label: string, min: number, max: number): number | undefined {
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

function matchCatalogCities(cityQuery: string, stateFilter?: string, countryFilter?: string): RahuKaalLocationEntry[] {
  const rawToken = normalizeLocationToken(cityQuery);
  if (!rawToken) return [];
  const aliasedToken = CITY_ALIASES[rawToken] ?? rawToken;
  const targetState = stateFilter ? normalizeStateName(stateFilter) : '';
  const targetCountry = countryFilter ? normalizeLocationToken(countryFilter) : '';

  return UNIFIED_CITY_CATALOG.filter((entry) => {
    const entryToken = normalizeLocationToken(entry.name);
    const entryAliased = CITY_ALIASES[entryToken] ?? entryToken;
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

interface ResolvedRahuKaalLocation {
  city: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezoneId: string;
  isStateEstimate?: boolean;
  locationPrecisionNote?: string;
}

function resolveValidatedRahuKaalLocation(query: Request['query']): ResolvedRahuKaalLocation {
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

  // Case 1: Explicit lat & lng coordinates provided -> always calculate from those exact coordinates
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

  // Case 2: City/location string provided without explicit coordinates -> resolve strictly (state-aware)
  if (cityParam) {
    const segments = cityParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const primaryCity = segments[0] ?? cityParam;
    const inferredState = stateParam ?? (segments.length >= 2 ? segments[1] : undefined);
    const inferredCountry = countryParam ?? (segments.length >= 3 ? segments[2] : undefined);

    // 2A. Try state-filtered match first when state is provided or parsed from "City, State"
    if (inferredState) {
      const exactMatches = matchCatalogCities(primaryCity, inferredState, inferredCountry);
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

      // Check if city exists only in OTHER states so we give a precise error instead of silently returning wrong coords
      const otherStateMatches = matchCatalogCities(primaryCity);
      if (otherStateMatches.length > 0) {
        const availableStates = otherStateMatches.map((m) => `${m.state}, ${m.country}`).join('; ');
        throw new Error(
          `City "${primaryCity}" was not found in "${inferredState}". Supported locations for "${primaryCity}": ${availableStates}.`
        );
      }
    } else {
      // 2B. City provided without state
      const matches = matchCatalogCities(primaryCity, undefined, inferredCountry);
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
        // If one match is in MAJOR_PANCHANG_CITIES (e.g., Hyderabad, Telangana, India), prefer it cleanly;
        // otherwise require explicit state disambiguation (e.g., Aurangabad -> Maharashtra vs Bihar).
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

    // 2C. If the user entered an Indian State name in the location box, resolve clearly as a state-level estimate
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

  // Case 3: State-only query (e.g. ?state=Rajasthan without city/coords) -> explicit representative estimate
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

/**
 * GET /api/rahu-kaal?date=YYYY-MM-DD&city=Delhi&state=Delhi&lat=28.6139&lng=77.209&tz=Asia/Kolkata
 */
rahuKaalRouter.get(
  '/',
  createRateLimiter('rahu_kaal_daily', 90, 60_000),
  async (req: Request, res: Response) => {
    try {
      if (req.query.date !== undefined && typeof req.query.date === 'string' && req.query.date.trim() === '') {
        res.status(400).json({
          error: 'Invalid date parameter. Expected a valid YYYY-MM-DD calendar date between 1800 and 2200.',
        });
        return;
      }

      const loc = resolveValidatedRahuKaalLocation(req.query);
      const dateRaw = readSafeQueryString(req.query.date, 'date', 20);
      if (dateRaw && !isValidIsoDate(dateRaw)) {
        res.status(400).json({
          error: 'Invalid date parameter. Expected a valid YYYY-MM-DD calendar date between 1800 and 2200.',
        });
        return;
      }

      const nowMs = Date.now();
      const dateStr = dateRaw ?? getLocalDateStringInZone(new Date(nowMs), loc.timezoneId);

      const cacheKey = buildRahuKaalCacheKey({
        date: dateStr,
        lat: loc.lat,
        lng: loc.lng,
        timezoneId: loc.timezoneId,
      });

      const cached = await getCachedRahuKaal(
        cacheKey,
        {
          city: loc.city,
          state: loc.state,
          country: loc.country,
          isStateEstimate: loc.isStateEstimate,
          locationPrecisionNote: loc.locationPrecisionNote,
        },
        nowMs
      );

      if (cached) {
        res.setHeader('Cache-Control', cached.dateInfo.isTodayInLocation ? 'no-store' : 'public, max-age=3600');
        res.json({ rahuKaal: cached, cached: true });
        return;
      }

      const report = calculateRahuKaal({
        date: dateStr,
        city: loc.city,
        state: loc.state,
        country: loc.country,
        lat: loc.lat,
        lng: loc.lng,
        timezoneId: loc.timezoneId,
        isStateEstimate: loc.isStateEstimate,
        locationPrecisionNote: loc.locationPrecisionNote,
        referenceUtcMs: nowMs,
      });

      void storeCachedRahuKaal(cacheKey, report);

      res.setHeader('Cache-Control', report.dateInfo.isTodayInLocation ? 'no-store' : 'public, max-age=3600');
      res.json({ rahuKaal: report, cached: false });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to calculate Rahu Kaal for the requested parameters.';
      res.status(400).json({ error: message });
    }
  }
);

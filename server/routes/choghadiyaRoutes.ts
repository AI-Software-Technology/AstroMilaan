/**
 * ASTRO MILAAN — Automatic Choghadiya Backend API Routes
 *
 * Endpoint:
 *   GET /api/choghadiya - Automatic Day & Night Choghadiya + Sun/Moon timings + Live Active Period
 *
 * Reuses:
 *   - GET /api/panchang/cities for city autocomplete
 *   - GET /api/panchang/festivals for upcoming Hindu festivals
 *   - Existing curated city catalogs, IANA timezone utilities, rate limiter, and MongoDB Atlas cache
 *
 * Security & Input Validation:
 *   - Primitive string query parameters only (rejects arrays, objects, NoSQL operators)
 *   - Strict numeric parsing for latitude [-90, 90] and longitude [-180, 180]
 *   - Strict YYYY-MM-DD calendar date validation (1800–2200)
 *   - Strict IANA timezone validation
 *   - Unknown city names rejected cleanly with HTTP 400 (never silently falls back to Delhi)
 */

import { Router, Request, Response } from 'express';
import { createRateLimiter } from './kundliRoutes';
import { CURATED_CITIES } from '../utils/kundliCities';
import {
  DEFAULT_PANCHANG_CITY,
  findMajorPanchangCity,
} from '../../src/data/panchangCities';
import {
  getLocalDateStringInZone,
  isValidIsoDate,
} from '../../src/utils/panchang/panchangEngine';
import {
  calculateChoghadiya,
} from '../../src/utils/panchang/choghadiyaEngine';
import {
  isValidIanaTimezone,
  resolveIanaTimezone,
} from '../../src/utils/kundli/timezone';
import {
  buildChoghadiyaCacheKey,
  getCachedChoghadiya,
  storeCachedChoghadiya,
} from '../utils/panchangCache';

export const choghadiyaRouter = Router();

const UNSAFE_QUERY_CHARS = /[\$\{\}\[\]\x00-\x1f]/;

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

function findCuratedCityByName(query: string) {
  const normalized = query.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (!normalized) return undefined;
  const aliases: Record<string, string> = {
    bangalore: 'bengaluru',
    bombay: 'mumbai',
    calcutta: 'kolkata',
    madras: 'chennai',
    benares: 'varanasi',
    banaras: 'varanasi',
    kashi: 'varanasi',
    delhi: 'new delhi',
    trivandrum: 'thiruvananthapuram',
    cochin: 'kochi',
    allahabad: 'prayagraj',
    gurgaon: 'gurugram',
    mysore: 'mysuru',
    mangalore: 'mangaluru',
  };
  const target = aliases[normalized] ?? normalized;
  return CURATED_CITIES.find((c) => {
    const cname = c.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    return cname === target || cname === normalized;
  });
}

function resolveValidatedChoghadiyaLocation(query: Request['query']): {
  city: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezoneId: string;
} {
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

  // If a city or location name was provided without explicit coordinates, resolve strictly against known cities.
  if (latParam === undefined && lngParam === undefined && cityParam) {
    // Support comma-separated display strings like "Mumbai, Maharashtra, India" by checking primary city segment too
    const primarySegment = cityParam.split(',')[0]?.trim() || cityParam;
    const matchedMajor = findMajorPanchangCity(cityParam) ?? findMajorPanchangCity(primarySegment);
    if (matchedMajor) {
      return {
        city: matchedMajor.name,
        state: stateParam ?? matchedMajor.state,
        country: countryParam ?? matchedMajor.country,
        lat: matchedMajor.lat,
        lng: matchedMajor.lng,
        timezoneId: tzParam ?? matchedMajor.timezoneId,
      };
    }

    const matchedCurated = findCuratedCityByName(cityParam) ?? findCuratedCityByName(primarySegment);
    if (matchedCurated) {
      return {
        city: matchedCurated.name,
        state: stateParam ?? matchedCurated.state,
        country: countryParam ?? matchedCurated.country,
        lat: matchedCurated.lat,
        lng: matchedCurated.lng,
        timezoneId: tzParam ?? matchedCurated.timezoneId,
      };
    }

    throw new Error(
      `Unknown city "${cityParam}". Please choose a supported city from suggestions or provide valid latitude and longitude coordinates.`
    );
  }

  const lat = latParam ?? DEFAULT_PANCHANG_CITY.lat;
  const lng = lngParam ?? DEFAULT_PANCHANG_CITY.lng;
  const timezoneId = tzParam ?? resolveIanaTimezone(lat, lng);

  return {
    city: cityParam ?? DEFAULT_PANCHANG_CITY.name,
    state: stateParam ?? (cityParam ? '' : DEFAULT_PANCHANG_CITY.state),
    country: countryParam ?? DEFAULT_PANCHANG_CITY.country,
    lat,
    lng,
    timezoneId,
  };
}

/**
 * GET /api/choghadiya?date=YYYY-MM-DD&city=Delhi&lat=28.6139&lng=77.209&tz=Asia/Kolkata
 */
choghadiyaRouter.get(
  '/',
  createRateLimiter('choghadiya_daily', 90, 60_000),
  async (req: Request, res: Response) => {
    try {
      // Reject explicitly empty date strings instead of silently treating as omitted
      if (req.query.date !== undefined && typeof req.query.date === 'string' && req.query.date.trim() === '') {
        res.status(400).json({
          error: 'Invalid date parameter. Expected a valid YYYY-MM-DD calendar date between 1800 and 2200.',
        });
        return;
      }

      const loc = resolveValidatedChoghadiyaLocation(req.query);
      const dateRaw = readSafeQueryString(req.query.date, 'date', 20);
      if (dateRaw && !isValidIsoDate(dateRaw)) {
        res.status(400).json({
          error: 'Invalid date parameter. Expected a valid YYYY-MM-DD calendar date between 1800 and 2200.',
        });
        return;
      }

      const nowMs = Date.now();
      const dateStr = dateRaw ?? getLocalDateStringInZone(new Date(nowMs), loc.timezoneId);

      const cacheKey = buildChoghadiyaCacheKey({
        date: dateStr,
        lat: loc.lat,
        lng: loc.lng,
        timezoneId: loc.timezoneId,
      });

      const cached = await getCachedChoghadiya(
        cacheKey,
        {
          city: loc.city,
          state: loc.state,
          country: loc.country,
        },
        nowMs
      );

      if (cached) {
        res.setHeader('Cache-Control', cached.dateInfo.isTodayInLocation ? 'no-store' : 'public, max-age=3600');
        res.json({ choghadiya: cached, cached: true });
        return;
      }

      const report = calculateChoghadiya({
        date: dateStr,
        city: loc.city,
        state: loc.state,
        country: loc.country,
        lat: loc.lat,
        lng: loc.lng,
        timezoneId: loc.timezoneId,
        referenceUtcMs: nowMs,
      });

      void storeCachedChoghadiya(cacheKey, report);

      res.setHeader('Cache-Control', report.dateInfo.isTodayInLocation ? 'no-store' : 'public, max-age=3600');
      res.json({ choghadiya: report, cached: false });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to calculate Choghadiya for the requested parameters.';
      res.status(400).json({ error: message });
    }
  }
);

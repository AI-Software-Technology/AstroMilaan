/**
 * ASTRO MILAAN — Today Panchang (Panchangam) Backend API Routes
 *
 * Endpoints:
 *   GET /api/panchang             - Automatic Panchang calculation by date & location
 *   GET /api/panchang/cities      - Unified state-aware city search/autocomplete + 24 major Indian cities
 *   GET /api/panchang/festivals   - Dynamically computed upcoming Hindu festivals & vrats
 *
 * Security & Validation:
 *   - Strict primitive query parameter validation (rejects non-strings / NoSQL operators)
 *   - State-aware city resolution with same-name disambiguation and explicit state-estimate disclosure
 *   - Rejects mismatched city+state, ambiguous same-name cities without state, and unknown cities with HTTP 400
 *   - Latitude [-90, 90], Longitude [-180, 180], ISO date 1800–2200, IANA timezone validation
 *   - Per-IP sliding-window rate limiting
 *   - Safe caching keyed by (date, normalized lat, normalized lng, timezone, engineVersion)
 */

import { Router, Request, Response } from 'express';
import { createRateLimiter } from './kundliRoutes';
import { searchCities } from '../utils/kundliCities';
import {
  DEFAULT_PANCHANG_CITY,
  MAJOR_PANCHANG_CITIES,
} from '../../src/data/panchangCities';
import {
  normalizeLocationToken,
  normalizeStateName,
} from '../../src/data/rahuKaalLocations';
import {
  calculateTodayPanchang,
  getLocalDateStringInZone,
  isValidIsoDate,
} from '../../src/utils/panchang/panchangEngine';
import { computeUpcomingFestivals } from '../../src/utils/panchang/festivalEngine';
import {
  buildFestivalsCacheKey,
  buildPanchangCacheKey,
  getCachedFestivals,
  getCachedPanchang,
  storeCachedFestivals,
  storeCachedPanchang,
} from '../utils/panchangCache';
import {
  readSafeQueryString,
  readStrictOptionalNumber,
  resolveValidatedPanchangLocation,
  searchUnifiedCatalogCities,
} from '../utils/panchangLocationResolver';

export const panchangRouter = Router();

/**
 * GET /api/panchang?date=YYYY-MM-DD&city=Delhi&state=Delhi&lat=28.6139&lng=77.209&tz=Asia/Kolkata
 */
panchangRouter.get(
  '/',
  createRateLimiter('panchang_daily', 90, 60_000),
  async (req: Request, res: Response) => {
    try {
      if (req.query.date !== undefined && typeof req.query.date === 'string' && req.query.date.trim() === '') {
        res.status(400).json({
          error: 'Invalid date parameter. Expected a valid YYYY-MM-DD calendar date between 1800 and 2200.',
        });
        return;
      }

      const loc = resolveValidatedPanchangLocation(req.query);
      const dateRaw = readSafeQueryString(req.query.date, 'date', 20);
      if (dateRaw && !isValidIsoDate(dateRaw)) {
        res.status(400).json({
          error: 'Invalid date parameter. Expected a valid YYYY-MM-DD calendar date between 1800 and 2200.',
        });
        return;
      }

      const dateStr = dateRaw ?? getLocalDateStringInZone(new Date(), loc.timezoneId);
      const cacheKey = buildPanchangCacheKey({
        date: dateStr,
        lat: loc.lat,
        lng: loc.lng,
        timezoneId: loc.timezoneId,
      });

      const cached = await getCachedPanchang(cacheKey, {
        city: loc.city,
        state: loc.state,
        country: loc.country,
        isStateEstimate: loc.isStateEstimate,
        locationPrecisionNote: loc.locationPrecisionNote,
      });

      if (cached) {
        res.setHeader('Cache-Control', cached.dateInfo.isTodayInLocation ? 'public, max-age=60' : 'public, max-age=3600');
        res.json({ panchang: cached, cached: true });
        return;
      }

      const report = calculateTodayPanchang({
        date: dateStr,
        city: loc.city,
        state: loc.state,
        country: loc.country,
        lat: loc.lat,
        lng: loc.lng,
        timezoneId: loc.timezoneId,
        isStateEstimate: loc.isStateEstimate,
        locationPrecisionNote: loc.locationPrecisionNote,
      });

      void storeCachedPanchang(cacheKey, report);

      res.setHeader('Cache-Control', report.dateInfo.isTodayInLocation ? 'public, max-age=60' : 'public, max-age=3600');
      res.json({ panchang: report, cached: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to calculate Panchang for the requested parameters.';
      res.status(400).json({ error: message });
    }
  }
);

/**
 * GET /api/panchang/cities?q=...&state=...
 */
panchangRouter.get(
  '/cities',
  createRateLimiter('panchang_cities', 90, 60_000),
  async (req: Request, res: Response) => {
    let q = '';
    let stateFilter: string | undefined;
    try {
      q = readSafeQueryString(req.query.q, 'q', 80) || '';
      stateFilter = readSafeQueryString(req.query.state, 'state', 80);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid search query parameter.';
      res.status(400).json({ error: message });
      return;
    }
    try {
      if (!q && !stateFilter) {
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.json({
          cities: MAJOR_PANCHANG_CITIES.map((c) => ({ ...c, source: 'curated' as const })),
          majorCities: MAJOR_PANCHANG_CITIES,
          defaultCity: DEFAULT_PANCHANG_CITY,
        });
        return;
      }

      // 1. Search unified state-aware curated + disambiguated catalog first (fast, offline-safe, exact)
      const unifiedMatches = searchUnifiedCatalogCities(q, stateFilter, 16);

      // 2. If few local matches and query has >= 3 chars, supplement with remote geocoder (filtered by state if given)
      let combined = [...unifiedMatches];
      if (q.length >= 3 && unifiedMatches.length < 5) {
        const remoteQuery = stateFilter && !q.includes(',') ? `${q}, ${stateFilter}` : q;
        const remoteCities = await searchCities(remoteQuery);
        const stateNorm = stateFilter ? normalizeStateName(stateFilter) : '';
        const seen = new Set(
          combined.map((c) => `${normalizeLocationToken(c.name)}|${normalizeStateName(c.state)}|${c.lat.toFixed(2)}`)
        );
        for (const remote of remoteCities) {
          if (stateNorm && remote.state && normalizeStateName(remote.state) !== stateNorm) {
            continue;
          }
          const key = `${normalizeLocationToken(remote.name)}|${normalizeStateName(remote.state)}|${remote.lat.toFixed(2)}`;
          if (!seen.has(key)) {
            seen.add(key);
            combined.push({
              name: remote.name,
              state: remote.state,
              country: remote.country,
              lat: remote.lat,
              lng: remote.lng,
              timezoneId: remote.timezoneId,
              source: 'curated',
            });
          }
        }
      }

      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.json({
        cities: combined.slice(0, 16),
        majorCities: MAJOR_PANCHANG_CITIES,
        defaultCity: DEFAULT_PANCHANG_CITY,
      });
    } catch {
      res.status(500).json({ error: 'Unable to search cities at this time.' });
    }
  }
);

/**
 * GET /api/panchang/festivals?date=YYYY-MM-DD&lat=28.6139&lng=77.209&tz=Asia/Kolkata&days=65&limit=14
 */
panchangRouter.get(
  '/festivals',
  createRateLimiter('panchang_festivals', 60, 60_000),
  async (req: Request, res: Response) => {
    try {
      const loc = resolveValidatedPanchangLocation(req.query);
      const dateRaw = readSafeQueryString(req.query.date, 'date', 20);
      if (dateRaw && !isValidIsoDate(dateRaw)) {
        res.status(400).json({
          error: 'Invalid date parameter. Expected a valid YYYY-MM-DD calendar date between 1800 and 2200.',
        });
        return;
      }

      const days = Math.floor(readStrictOptionalNumber(req.query.days, 'days', 15, 180) ?? 65);
      const limit = Math.floor(readStrictOptionalNumber(req.query.limit, 'limit', 5, 100) ?? 24);
      const fromDate = dateRaw ?? getLocalDateStringInZone(new Date(), loc.timezoneId);

      const cacheKey = buildFestivalsCacheKey({
        fromDate,
        days,
        limit,
        lat: loc.lat,
        lng: loc.lng,
        timezoneId: loc.timezoneId,
      });

      const cached = await getCachedFestivals(cacheKey, loc.city);
      if (cached) {
        res.setHeader('Cache-Control', 'public, max-age=1800');
        res.json({ ...cached, cached: true });
        return;
      }

      const data = computeUpcomingFestivals({
        fromDate,
        days,
        limit,
        city: loc.city,
        lat: loc.lat,
        lng: loc.lng,
        timezoneId: loc.timezoneId,
      });

      void storeCachedFestivals(cacheKey, data);

      res.setHeader('Cache-Control', 'public, max-age=1800');
      res.json({ ...data, cached: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to calculate upcoming festivals.';
      res.status(400).json({ error: message });
    }
  }
);

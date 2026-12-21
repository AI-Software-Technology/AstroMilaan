/**
 * ASTRO MILAAN — Automatic Today Vaar Backend API Route
 *
 * Endpoint:
 *   GET /api/vaar - Sunrise-to-next-sunrise Hindu Vaar, ruling planet, pre-sunrise vs selected-date
 *                   distinction, live transition countdown, and verbatim Panchang summary for any
 *                   validated city, state, or coordinates.
 *
 * Reuses:
 *   - Shared state-aware location resolver (`server/utils/panchangLocationResolver.ts`)
 *   - Shared Today Panchang astronomical engine via `calculateTodayVaar` (`src/utils/panchang/vaarEngine.ts`)
 *   - Shared L1/L2 boundary-aware cache with state-estimate metadata isolation (`server/utils/panchangCache.ts`)
 *   - Shared IP rate limiter (`createRateLimiter` from `server/routes/kundliRoutes.ts`)
 *
 * Security & Input Validation:
 *   - Rejects arrays, objects, NoSQL operator characters, and control characters
 *   - Validates YYYY-MM-DD calendar date (1800–2200), latitude [-90, 90], longitude [-180, 180], IANA timezone
 *   - Rejects unknown cities, ambiguous same-name cities without state, and mismatched city+state pairs with HTTP 400
 *   - Never silently falls back to Delhi for invalid inputs
 *   - Stateless computation: never persists personal or guest calculation records
 */

import { Router, Request, Response } from 'express';
import { createRateLimiter } from './kundliRoutes';
import {
  readSafeQueryString,
  resolveValidatedPanchangLocation,
} from '../utils/panchangLocationResolver';
import {
  getLocalDateStringInZone,
  isValidIsoDate,
} from '../../src/utils/panchang/panchangEngine';
import { calculateTodayVaar } from '../../src/utils/panchang/vaarEngine';
import {
  buildVaarCacheKey,
  getCachedVaar,
  storeCachedVaar,
} from '../utils/panchangCache';

export const vaarRouter = Router();

/**
 * GET /api/vaar?date=YYYY-MM-DD&city=Delhi&state=Delhi&latitude=28.6139&longitude=77.209&timezone=Asia/Kolkata
 */
vaarRouter.get(
  '/',
  createRateLimiter('vaar_daily', 90, 60_000),
  async (req: Request, res: Response) => {
    try {
      // Reject explicitly empty or non-string date parameter (e.g. ?date= or ?date=a&date=b)
      if (req.query.date !== undefined) {
        if (typeof req.query.date !== 'string' || req.query.date.trim() === '') {
          res.status(400).json({
            error: 'Invalid date parameter. Expected a valid YYYY-MM-DD calendar date between 1800 and 2200.',
          });
          return;
        }
      }

      const loc = resolveValidatedPanchangLocation(req.query);
      const dateRaw = readSafeQueryString(req.query.date, 'date', 20);
      if (dateRaw && !isValidIsoDate(dateRaw)) {
        res.status(400).json({
          error: 'Invalid date parameter. Expected a valid YYYY-MM-DD calendar date between 1800 and 2200.',
        });
        return;
      }

      const nowMs = Date.now();
      const dateStr = dateRaw ?? getLocalDateStringInZone(new Date(nowMs), loc.timezoneId);

      const cacheKey = buildVaarCacheKey({
        date: dateStr,
        lat: loc.lat,
        lng: loc.lng,
        timezoneId: loc.timezoneId,
      });

      const cached = await getCachedVaar(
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
        res.setHeader(
          'Cache-Control',
          cached.dateInfo.isTodayInLocation ? 'no-store' : 'public, max-age=3600'
        );
        res.json({ vaar: cached, cached: true });
        return;
      }

      const report = calculateTodayVaar({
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

      void storeCachedVaar(cacheKey, report);

      res.setHeader(
        'Cache-Control',
        report.dateInfo.isTodayInLocation ? 'no-store' : 'public, max-age=3600'
      );
      res.json({ vaar: report, cached: false });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to calculate Today Vaar for the requested parameters.';
      res.status(400).json({ error: message });
    }
  }
);

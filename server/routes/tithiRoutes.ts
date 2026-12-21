/**
 * ASTRO MILAAN — Automatic Today Tithi Backend API Route
 *
 * Endpoint:
 *   GET /api/tithi - Automatic Hindu Tithi, Paksha, Current/Sunrise/Selected-Date distinction,
 *                    Full Civil-Day Transitions Timeline, Panchang Summary, Maas/Samvat/Ritu,
 *                    and Sunrise/Sunset/Moonrise/Moonset for any valid city or coordinates.
 *
 * Reuses:
 *   - Shared state-aware location resolver (`server/utils/panchangLocationResolver.ts`)
 *   - Shared Today Panchang astronomical engine via `calculateTodayTithi` (`src/utils/panchang/tithiEngine.ts`)
 *   - Shared L1/L2 boundary-aware cache with state-estimate metadata isolation (`server/utils/panchangCache.ts`)
 *   - Shared IP rate limiter (`createRateLimiter` from `server/routes/kundliRoutes.ts`)
 *
 * Security & Input Validation:
 *   - Rejects arrays, objects, NoSQL operator characters, control characters
 *   - Validates YYYY-MM-DD calendar date (1800–2200), latitude [-90, 90], longitude [-180, 180], IANA timezone
 *   - Rejects unknown cities, ambiguous same-name cities without state, and mismatched city+state pairs with HTTP 400
 *   - Never silently falls back to Delhi for invalid inputs
 *   - Stateless computation: does not persist guest calculation records in MongoDB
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
import { calculateTodayTithi } from '../../src/utils/panchang/tithiEngine';
import {
  buildTithiCacheKey,
  getCachedTithi,
  storeCachedTithi,
} from '../utils/panchangCache';

export const tithiRouter = Router();

/**
 * GET /api/tithi?date=YYYY-MM-DD&city=Delhi&state=Delhi&latitude=28.6139&longitude=77.209&timezone=Asia/Kolkata
 */
tithiRouter.get(
  '/',
  createRateLimiter('tithi_daily', 90, 60_000),
  async (req: Request, res: Response) => {
    try {
      // Reject explicitly empty date string (e.g. ?date=)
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

      const cacheKey = buildTithiCacheKey({
        date: dateStr,
        lat: loc.lat,
        lng: loc.lng,
        timezoneId: loc.timezoneId,
      });

      const cached = await getCachedTithi(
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
        res.json({ tithi: cached, cached: true });
        return;
      }

      const report = calculateTodayTithi({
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

      void storeCachedTithi(cacheKey, report);

      res.setHeader(
        'Cache-Control',
        report.dateInfo.isTodayInLocation ? 'no-store' : 'public, max-age=3600'
      );
      res.json({ tithi: report, cached: false });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to calculate Today Tithi for the requested parameters.';
      res.status(400).json({ error: message });
    }
  }
);

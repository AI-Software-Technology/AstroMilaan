/**
 * ASTRO MILAAN — Shubh Muhurat 2026–27 Backend API Routes
 *
 * Endpoints:
 *   GET /api/shubh-muhurat          - Occasion-specific, city-specific Shubh Muhurats for 2026–2027
 *   GET /api/shubh-muhurat/upcoming - Upcoming Shubh Muhurats across occasions for the selected city
 *
 * Reuses:
 *   - Shared state-aware location resolver (`server/utils/panchangLocationResolver.ts`)
 *   - Shared Panchang astronomy & Muhurat engine (`src/utils/panchang/shubhMuhuratEngine.ts`)
 *   - Shared L1/L2 cache (`server/utils/panchangCache.ts`)
 *   - Shared IP rate limiter (`createRateLimiter` from `server/routes/kundliRoutes.ts`)
 *
 * Security & Validation:
 *   - Strictly validates occasion, year (2026/2027), month (all or 1–12), coordinates, timezone, city & state
 *   - Rejects unknown cities, ambiguous same-name cities without state, and mismatched city+state with HTTP 400
 *   - Never silently falls back to Delhi for invalid inputs
 *   - Stateless computation (zero personal user data persistence)
 */

import { Router, Request, Response } from 'express';
import { createRateLimiter } from './kundliRoutes';
import {
  readSafeQueryString,
  resolveValidatedPanchangLocation,
} from '../utils/panchangLocationResolver';
import { getLocalDateStringInZone } from '../../src/utils/panchang/panchangEngine';
import {
  SupportedMuhuratYear,
  VALID_MUHURAT_OCCASIONS,
  calculateShubhMuhurats,
  calculateUpcomingMuhuratsSummary,
  isValidMuhuratOccasion,
} from '../../src/utils/panchang/shubhMuhuratEngine';
import {
  buildShubhMuhuratCacheKey,
  buildUpcomingMuhuratCacheKey,
  getCachedShubhMuhurat,
  getCachedUpcomingMuhurat,
  storeCachedShubhMuhurat,
  storeCachedUpcomingMuhurat,
} from '../utils/panchangCache';
import {
  buildShubhMuhuratPdfFilename,
  generateShubhMuhuratPdfBuffer,
} from '../utils/shubhMuhuratPdfGenerator';

export const shubhMuhuratRouter = Router();

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseBooleanQueryParam(raw: unknown, fieldName: string, defaultValue: boolean): boolean {
  if (raw === undefined) return defaultValue;
  const val = readSafeQueryString(raw, fieldName, 12);
  if (!val) return defaultValue;
  const lower = val.toLowerCase();
  if (lower === 'true' || lower === '1') return true;
  if (lower === 'false' || lower === '0') return false;
  throw new Error(`Invalid ${fieldName} parameter. Expected "true" or "false".`);
}

/**
 * GET /api/shubh-muhurat?occasion=marriage&year=2026&month=all&city=New+Delhi&state=Delhi&onlyUpcoming=true
 */
shubhMuhuratRouter.get(
  '/',
  createRateLimiter('shubh_muhurat_finder', 60, 60_000),
  async (req: Request, res: Response) => {
    try {
      const occasionRaw = readSafeQueryString(req.query.occasion, 'occasion', 40) || 'marriage';
      const occasionNorm = occasionRaw.toLowerCase();
      if (!isValidMuhuratOccasion(occasionNorm)) {
        res.status(400).json({
          error: `Unsupported occasion "${occasionRaw}". Valid occasions: ${VALID_MUHURAT_OCCASIONS.join(', ')}.`,
        });
        return;
      }

      const yearRaw = readSafeQueryString(req.query.year, 'year', 8);
      const yearNum = yearRaw ? Number(yearRaw) : 2026;
      if (!Number.isInteger(yearNum) || (yearNum !== 2026 && yearNum !== 2027)) {
        res.status(400).json({
          error: 'Invalid year parameter. Supported Shubh Muhurat years are 2026 and 2027.',
        });
        return;
      }
      const year = yearNum as SupportedMuhuratYear;

      const monthRaw = readSafeQueryString(req.query.month, 'month', 12);
      let month: 'all' | number = 'all';
      if (monthRaw && monthRaw.toLowerCase() !== 'all') {
        const parsedMonth = Number(monthRaw);
        if (!Number.isInteger(parsedMonth) || parsedMonth < 1 || parsedMonth > 12) {
          res.status(400).json({
            error: 'Invalid month parameter. Expected "all" or a month number between 1 and 12.',
          });
          return;
        }
        month = parsedMonth;
      }

      const onlyUpcoming = parseBooleanQueryParam(req.query.onlyUpcoming, 'onlyUpcoming', false);
      const includeDetailedPanchang = parseBooleanQueryParam(
        req.query.includeDetailedPanchang,
        'includeDetailedPanchang',
        true
      );

      // Strictly validate location (never falls back to Delhi on invalid city/state/coords)
      const loc = resolveValidatedPanchangLocation(req.query);
      const nowMs = Date.now();
      const todayInZone = getLocalDateStringInZone(new Date(nowMs), loc.timezoneId);

      const cacheKey = buildShubhMuhuratCacheKey({
        occasion: occasionNorm,
        year,
        month,
        onlyUpcoming,
        todayInZone,
        lat: loc.lat,
        lng: loc.lng,
        timezoneId: loc.timezoneId,
      });

      const cached = await getCachedShubhMuhurat(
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
        res.setHeader('Cache-Control', 'public, max-age=1800');
        res.json({
          report: {
            ...cached,
            filters: { ...cached.filters, includeDetailedPanchang },
          },
          cached: true,
        });
        return;
      }

      const report = calculateShubhMuhurats({
        occasion: occasionNorm,
        year,
        month,
        onlyUpcoming,
        includeDetailedPanchang,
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

      void storeCachedShubhMuhurat(cacheKey, report);

      res.setHeader('Cache-Control', 'public, max-age=1800');
      res.json({ report, cached: false });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to calculate Shubh Muhurat for the requested parameters.';
      res.status(400).json({ error: message });
    }
  }
);

/**
 * GET /api/shubh-muhurat/upcoming?city=New+Delhi&state=Delhi&limit=4
 */
shubhMuhuratRouter.get(
  '/upcoming',
  createRateLimiter('shubh_muhurat_upcoming', 60, 60_000),
  async (req: Request, res: Response) => {
    try {
      const limitRaw = readSafeQueryString(req.query.limit, 'limit', 6);
      let perOccasionLimit = 4;
      if (limitRaw) {
        const parsed = Number(limitRaw);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 8) {
          res.status(400).json({
            error: 'Invalid limit parameter. Expected an integer between 1 and 8.',
          });
          return;
        }
        perOccasionLimit = parsed;
      }

      const loc = resolveValidatedPanchangLocation(req.query);
      const nowMs = Date.now();
      const todayInZone = getLocalDateStringInZone(new Date(nowMs), loc.timezoneId);

      const cacheKey = buildUpcomingMuhuratCacheKey({
        todayInZone,
        perOccasionLimit,
        lat: loc.lat,
        lng: loc.lng,
        timezoneId: loc.timezoneId,
      });

      const cached = await getCachedUpcomingMuhurat(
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
        res.setHeader('Cache-Control', 'public, max-age=1800');
        res.json({ upcoming: cached, cached: true });
        return;
      }

      const upcoming = calculateUpcomingMuhuratsSummary({
        city: loc.city,
        state: loc.state,
        country: loc.country,
        lat: loc.lat,
        lng: loc.lng,
        timezoneId: loc.timezoneId,
        isStateEstimate: loc.isStateEstimate,
        locationPrecisionNote: loc.locationPrecisionNote,
        referenceUtcMs: nowMs,
        perOccasionLimit,
      });

      void storeCachedUpcomingMuhurat(cacheKey, upcoming);

      res.setHeader('Cache-Control', 'public, max-age=1800');
      res.json({ upcoming, cached: false });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to calculate upcoming Shubh Muhurats for the requested location.';
      res.status(400).json({ error: message });
    }
  }
);

/**
 * GET /api/shubh-muhurat/pdf?occasion=marriage&date=2026-02-06&city=New+Delhi&state=Delhi
 *
 * Authoritatively recalculates the requested date & occasion for the validated city
 * and returns a cleanly formatted A4 PDF report (no client-injected PDF text).
 */
shubhMuhuratRouter.get(
  '/pdf',
  createRateLimiter('shubh_muhurat_pdf', 30, 60_000),
  async (req: Request, res: Response) => {
    try {
      const occasionRaw = readSafeQueryString(req.query.occasion, 'occasion', 40);
      if (!occasionRaw) {
        res.status(400).json({ error: 'Missing required occasion parameter.' });
        return;
      }
      const occasionNorm = occasionRaw.toLowerCase();
      if (!isValidMuhuratOccasion(occasionNorm)) {
        res.status(400).json({
          error: `Unsupported occasion "${occasionRaw}". Valid occasions: ${VALID_MUHURAT_OCCASIONS.join(', ')}.`,
        });
        return;
      }

      const dateRaw = readSafeQueryString(req.query.date, 'date', 16);
      const match = dateRaw ? ISO_DATE_RE.exec(dateRaw) : null;
      if (!match) {
        res.status(400).json({ error: 'Invalid date parameter. Expected YYYY-MM-DD.' });
        return;
      }
      const yearNum = Number(match[1]);
      const monthNum = Number(match[2]);
      const dayNum = Number(match[3]);
      if ((yearNum !== 2026 && yearNum !== 2027) || monthNum < 1 || monthNum > 12 || dayNum < 1 || dayNum > 31) {
        res.status(400).json({
          error: 'Invalid date parameter. Supported Shubh Muhurat dates fall within 2026–2027.',
        });
        return;
      }
      const checkDt = new Date(Date.UTC(yearNum, monthNum - 1, dayNum));
      if (
        checkDt.getUTCFullYear() !== yearNum ||
        checkDt.getUTCMonth() !== monthNum - 1 ||
        checkDt.getUTCDate() !== dayNum
      ) {
        res.status(400).json({ error: 'Invalid calendar date supplied.' });
        return;
      }

      const loc = resolveValidatedPanchangLocation(req.query);
      const nowMs = Date.now();

      const report = calculateShubhMuhurats({
        occasion: occasionNorm,
        year: yearNum as SupportedMuhuratYear,
        month: monthNum,
        onlyUpcoming: false,
        includeDetailedPanchang: true,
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

      const item = report.muhurats.find((m) => m.date === dateRaw);
      if (!item) {
        res.status(404).json({
          error: `No qualifying ${report.occasion.label} found on ${dateRaw} for ${report.location.city}.`,
        });
        return;
      }

      const pdfBuffer = await generateShubhMuhuratPdfBuffer({
        item,
        report,
        generatedAt: new Date(nowMs),
      });

      const filename = buildShubhMuhuratPdfFilename(item, report.location);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.send(pdfBuffer);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to generate Shubh Muhurat PDF report.';
      res.status(400).json({ error: message });
    }
  }
);

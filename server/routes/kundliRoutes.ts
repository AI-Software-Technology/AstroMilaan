/**
 * ASTRO MILAAN - Free Kundli Backend API Routes
 * Endpoints:
 *   GET  /api/kundli/cities?q=...   - Geocoded city search with IANA timezone resolution
 *   POST /api/kundli/calculate      - Server-side astronomical Vedic & KP calculation
 *   POST /api/kundli/pdf            - Genuine binary PDF download from the canonical report
 *
 * Security & Privacy:
 *   - Strict input validation (no untrusted raw execution or DB writes of guest PII)
 *   - Per-IP sliding-window rate limiting
 *   - Non-PII in-memory LRU caching (astronomical parameters only)
 *   - Safe filename sanitization on PDF Content-Disposition header
 */
import { Router, Request, Response, NextFunction } from 'express';
import {
  BirthDetails,
  CanonicalKundliReport,
  calculateKundli,
  validateBirthDetails,
} from '../../src/utils/kundliEngine';
import { searchCities } from '../utils/kundliCities';
import { generateKundliPdfBuffer } from '../utils/kundliPdfGenerator';

export const kundliRouter = Router();

// Per-IP Sliding Window Rate Limiter (guest abuse protection)
interface RateBucket {
  timestamps: number[];
}
const rateBuckets = new Map<string, RateBucket>();

export function createRateLimiter(bucketName: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const clientKey = `${bucketName}:${req.ip || req.socket.remoteAddress || 'unknown'}`;
    const now = Date.now();
    const bucket = rateBuckets.get(clientKey) || { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter(ts => now - ts < windowMs);

    if (bucket.timestamps.length >= maxRequests) {
      res.status(429).json({
        error: 'Too many requests. Please wait a moment before generating another Kundli report.',
        retryAfterSeconds: Math.ceil(windowMs / 1000),
      });
      return;
    }

    bucket.timestamps.push(now);
    rateBuckets.set(clientKey, bucket);

    // Periodic bound to prevent unbounded memory growth
    if (rateBuckets.size > 2000) {
      const oldestKey = rateBuckets.keys().next().value;
      if (oldestKey) rateBuckets.delete(oldestKey);
    }

    next();
  };
}

// Non-PII In-Memory Astronomical Calculation Cache (bounded LRU, 15-min TTL)
interface CachedCalc {
  report: CanonicalKundliReport;
  expiresAt: number;
}
const calcCache = new Map<string, CachedCalc>();
const CALC_CACHE_TTL_MS = 15 * 60 * 1000;
const CALC_CACHE_MAX_SIZE = 200;

function parseFiniteCoord(val: unknown, label: string): number {
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) throw new Error(`Valid finite ${label} coordinate is required.`);
    return val;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) throw new Error(`Valid ${label} coordinate is required.`);
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) throw new Error(`Valid finite ${label} coordinate is required.`);
    return parsed;
  }
  throw new Error(`Valid numeric ${label} coordinate is required.`);
}

export function parseAndValidateBirthPayload(body: Record<string, unknown>): BirthDetails {
  const fullName = typeof body.fullName === 'string' ? body.fullName.trim().slice(0, 120) : '';
  const genderRaw = typeof body.gender === 'string' ? body.gender.toLowerCase() : undefined;
  const gender =
    genderRaw === 'male' || genderRaw === 'female' || genderRaw === 'other'
      ? genderRaw
      : undefined;

  const dob = typeof body.dob === 'string' ? body.dob.trim() : '';
  const timeUnknown = Boolean(body.timeUnknown);
  const tob = typeof body.tob === 'string' ? body.tob.trim() : '';
  const place = typeof body.place === 'string' ? body.place.trim().slice(0, 140) : '';
  const state = typeof body.state === 'string' ? body.state.trim().slice(0, 100) : undefined;
  const country = typeof body.country === 'string' ? body.country.trim().slice(0, 100) : undefined;
  const lat = parseFiniteCoord(body.lat, 'latitude');
  const lng = parseFiniteCoord(body.lng, 'longitude');
  const timezone = typeof body.timezone === 'number' && Number.isFinite(body.timezone) ? body.timezone : 0;
  const timezoneId = typeof body.timezoneId === 'string' && body.timezoneId.trim() ? body.timezoneId.trim().slice(0, 64) : undefined;
  const language: 'en' | 'hi' = body.language === 'hi' ? 'hi' : 'en';
  const transitDate =
    typeof body.transitDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.transitDate.trim())
      ? body.transitDate.trim()
      : undefined;

  if (!place) {
    throw new Error('Birth city / place is required.');
  }

  const details: BirthDetails = {
    fullName,
    gender,
    dob,
    tob: timeUnknown ? '12:00' : tob,
    timeUnknown,
    place,
    state,
    country,
    lat,
    lng,
    timezone,
    timezoneId,
    language,
    transitDate,
  };

  validateBirthDetails(details);
  return details;
}

function getOrComputeCanonicalReport(details: BirthDetails): CanonicalKundliReport {
  const todayKey = details.transitDate || new Date().toISOString().slice(0, 10);
  // Key strictly on non-PII astronomical coordinates & date/time (no personal names stored in cache keys)
  const astroKey = [
    details.dob,
    details.timeUnknown ? 'UNKNOWN' : details.tob,
    details.lat.toFixed(4),
    details.lng.toFixed(4),
    details.timezoneId || 'AUTO',
    todayKey,
  ].join('|');

  const cached = calcCache.get(astroKey);
  if (cached && cached.expiresAt > Date.now()) {
    // Re-attach caller's non-cached metadata (name, gender, language, place label) cleanly
    const mergedDetails: BirthDetails = {
      ...cached.report.birthDetails,
      fullName: details.fullName,
      gender: details.gender,
      language: details.language,
      place: details.place,
      state: details.state,
      country: details.country,
    };
    return {
      ...cached.report,
      birthDetails: mergedDetails,
      details: mergedDetails,
    };
  }

  const report = calculateKundli(details);

  if (calcCache.size >= CALC_CACHE_MAX_SIZE) {
    const oldest = calcCache.keys().next().value;
    if (oldest) calcCache.delete(oldest);
  }
  calcCache.set(astroKey, {
    report,
    expiresAt: Date.now() + CALC_CACHE_TTL_MS,
  });

  return report;
}

/**
 * GET /api/kundli/cities?q=...
 */
kundliRouter.get(
  '/cities',
  createRateLimiter('kundli_cities', 60, 60_000),
  async (req: Request, res: Response) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 80) : '';
      const cities = await searchCities(q);
      res.json({ cities });
    } catch {
      res.status(500).json({ error: 'Unable to search cities at this time.' });
    }
  }
);

/**
 * POST /api/kundli/calculate
 */
kundliRouter.post(
  '/calculate',
  createRateLimiter('kundli_calculate', 40, 60_000),
  (req: Request, res: Response) => {
    try {
      if (!req.body || typeof req.body !== 'object') {
        res.status(400).json({ error: 'Invalid request payload.' });
        return;
      }
      const details = parseAndValidateBirthPayload(req.body as Record<string, unknown>);
      const report = getOrComputeCanonicalReport(details);
      res.json({ report });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid birth details provided.';
      res.status(400).json({ error: message });
    }
  }
);

/**
 * POST /api/kundli/pdf
 * Generates a real downloadable binary PDF from the canonical server-calculated report.
 */
kundliRouter.post(
  '/pdf',
  createRateLimiter('kundli_pdf', 20, 60_000),
  async (req: Request, res: Response) => {
    try {
      if (!req.body || typeof req.body !== 'object') {
        res.status(400).json({ error: 'Invalid request payload.' });
        return;
      }
      const body = req.body as Record<string, unknown>;
      const details = parseAndValidateBirthPayload(body);
      const chartStyle: 'north' | 'south' = body.chartStyle === 'south' ? 'south' : 'north';
      const report = getOrComputeCanonicalReport(details);
      const pdfBuffer = await generateKundliPdfBuffer(report, { chartStyle });

      const safeName =
        details.fullName.replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) ||
        'Janam_Kundli';
      const filename = `AstroMilaan_${safeName}_Kundli_${details.dob}.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', String(pdfBuffer.length));
      res.setHeader('Cache-Control', 'no-store');
      res.send(pdfBuffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate Kundli PDF report.';
      res.status(400).json({ error: message });
    }
  }
);

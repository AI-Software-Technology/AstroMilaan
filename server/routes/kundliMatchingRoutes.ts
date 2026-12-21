/**
 * ASTRO MILAAN — Kundli Matching (Kundli Milan) Backend API Routes
 *
 * Endpoints:
 *   POST /api/kundli-matching/calculate   - Stateless 36-point Ashtakoota & Dosha compatibility calculation
 *   POST /api/kundli-matching/pdf         - Genuine binary Unicode PDF download matching screen output
 *
 * Security & Privacy:
 *   - Independent strict validation of both Groom and Bride birth payloads:
 *       * Real calendar dates (rejects 2000-02-31, 1995-13-45, non-leap Feb 29, years outside 1850–2100)
 *       * Strict 24-hour clock times (rejects 24:00, 25:99, invalid minutes/seconds)
 *       * Validated IANA timezone identifiers via Intl.DateTimeFormat
 *       * Finite geographic latitude/longitude bounds
 *   - Clear separation of ValidationError (HTTP 400) vs unexpected calculation/PDF failures (HTTP 500)
 *   - Per-IP sliding-window rate limiting (reused from kundliRoutes, paired with Express trust proxy = 1)
 *   - Stateless guest matching: zero guest birth PII persisted to MongoDB or logged
 *   - Safe Content-Disposition filename sanitization and Cache-Control: no-store
 */

import { Router, Request, Response } from 'express';
import { calculateKundliMatching } from '../../src/utils/kundli/matchingEngine';
import { BirthDetails } from '../../src/utils/kundli/types';
import { createRateLimiter, parseAndValidateBirthPayload } from './kundliRoutes';
import { generateKundliMatchingPdfBuffer } from '../utils/kundliMatchingPdfGenerator';

export const kundliMatchingRouter = Router();

export class MatchingValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MatchingValidationError';
  }
}

export function isValidCalendarDate(dob: string): { valid: boolean; reason?: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  if (!match) {
    return { valid: false, reason: 'Valid date of birth (YYYY-MM-DD) is required.' };
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1850 || year > 2100) {
    return { valid: false, reason: 'Birth year must be between 1850 and 2100.' };
  }
  if (month < 1 || month > 12) {
    return { valid: false, reason: `Invalid birth month (${month}). Month must be between 01 and 12.` };
  }
  if (day < 1 || day > 31) {
    return { valid: false, reason: `Invalid birth day (${day}).` };
  }

  // Strict Gregorian calendar check (catches 2000-02-31, 2023-02-29, 2024-04-31, etc.)
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return { valid: false, reason: `Date "${dob}" is not a valid calendar date.` };
  }

  return { valid: true };
}

export function isValidClockTime(tob: string): { valid: boolean; reason?: string } {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(tob);
  if (!match) {
    return { valid: false, reason: 'Valid time of birth (HH:MM or HH:MM:SS) is required.' };
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = match[3] !== undefined ? Number(match[3]) : 0;

  if (hour < 0 || hour > 23) {
    return { valid: false, reason: `Invalid birth hour (${hour}). Hour must be between 00 and 23 (24:00 is not valid).` };
  }
  if (minute < 0 || minute > 59) {
    return { valid: false, reason: `Invalid birth minute (${minute}). Minute must be between 00 and 59.` };
  }
  if (second < 0 || second > 59) {
    return { valid: false, reason: `Invalid birth second (${second}). Second must be between 00 and 59.` };
  }
  return { valid: true };
}

export function isValidIanaTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function parsePartnerPayload(raw: unknown, label: 'Groom' | 'Bride'): BirthDetails {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new MatchingValidationError(`${label} birth details are required.`);
  }
  const record = raw as Record<string, unknown>;
  const strictTimeUnknown =
    record.timeUnknown === true ||
    (typeof record.timeUnknown === 'string' && record.timeUnknown.trim().toLowerCase() === 'true');
  const normalizedRecord: Record<string, unknown> = {
    ...record,
    timeUnknown: strictTimeUnknown,
  };

  let parsed: BirthDetails;
  try {
    parsed = parseAndValidateBirthPayload(normalizedRecord);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid birth details.';
    throw new MatchingValidationError(`${label}: ${msg}`);
  }

  // Strict Gregorian calendar date + supported ephemeris year range (1850–2100)
  const dobCheck = isValidCalendarDate(parsed.dob);
  if (!dobCheck.valid) {
    throw new MatchingValidationError(`${label}: ${dobCheck.reason}`);
  }

  // Strict 24-hour clock time check (when birth time is known)
  if (!parsed.timeUnknown) {
    const rawTob = typeof record.tob === 'string' ? record.tob.trim() : '';
    const tobCheck = isValidClockTime(rawTob);
    if (!tobCheck.valid) {
      throw new MatchingValidationError(`${label}: ${tobCheck.reason}`);
    }
  }

  // Strict IANA timezone validation via Intl API (reject invalid strings instead of silently ignoring)
  if (parsed.timezoneId !== undefined) {
    if (!isValidIanaTimezone(parsed.timezoneId)) {
      throw new MatchingValidationError(
        `${label}: Invalid IANA timezone identifier "${parsed.timezoneId}".`
      );
    }
  }

  return parsed;
}

function sanitizeFileSegment(raw: string, fallback: string): string {
  const cleaned = raw
    .replace(/[^A-Za-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  return cleaned || fallback;
}

/**
 * POST /api/kundli-matching/calculate
 */
kundliMatchingRouter.post(
  '/calculate',
  createRateLimiter('kundli_matching_calculate', 30, 60_000),
  (req: Request, res: Response) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const language: 'en' | 'hi' = body.language === 'hi' ? 'hi' : 'en';

    let groom: BirthDetails;
    let bride: BirthDetails;
    try {
      groom = parsePartnerPayload(body.groom, 'Groom');
      bride = parsePartnerPayload(body.bride, 'Bride');
    } catch (err) {
      const message =
        err instanceof MatchingValidationError
          ? err.message
          : 'Invalid birth details provided.';
      res.status(400).json({ error: message });
      return;
    }

    try {
      const report = calculateKundliMatching(groom, bride, language);
      if (process.env.NODE_ENV !== 'production') {
        console.info('[KundliMatchingAPI] /calculate completed', {
          language,
          groom: {
            dob: groom.dob,
            tob: groom.tob,
            timeUnknown: groom.timeUnknown,
            lat: groom.lat,
            lng: groom.lng,
            timezoneId: groom.timezoneId,
            d1Asc: report.groomCharts.D1?.ascendantSign ?? null,
            d9Present: Boolean(report.groomCharts.D9),
            d9Asc: report.groomCharts.D9?.ascendantSign ?? null,
          },
          bride: {
            dob: bride.dob,
            tob: bride.tob,
            timeUnknown: bride.timeUnknown,
            lat: bride.lat,
            lng: bride.lng,
            timezoneId: bride.timezoneId,
            d1Asc: report.brideCharts.D1?.ascendantSign ?? null,
            d9Present: Boolean(report.brideCharts.D9),
            d9Asc: report.brideCharts.D9?.ascendantSign ?? null,
          },
          totalScore: report.totalScore,
        });
      }
      res.setHeader('Cache-Control', 'no-store');
      res.json({ report });
    } catch (err) {
      console.error('[KundliMatching] Unexpected calculation error:', err instanceof Error ? err.message : 'Unknown');
      res.status(500).json({
        error: 'An unexpected server error occurred while calculating Kundli Matching. Please try again.',
      });
    }
  }
);

/**
 * POST /api/kundli-matching/pdf
 */
kundliMatchingRouter.post(
  '/pdf',
  createRateLimiter('kundli_matching_pdf', 20, 60_000),
  async (req: Request, res: Response) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const language: 'en' | 'hi' = body.language === 'hi' ? 'hi' : 'en';
    const chartStyle: 'north' | 'south' = body.chartStyle === 'south' ? 'south' : 'north';

    let groom: BirthDetails;
    let bride: BirthDetails;
    try {
      groom = parsePartnerPayload(body.groom, 'Groom');
      bride = parsePartnerPayload(body.bride, 'Bride');
    } catch (err) {
      const message =
        err instanceof MatchingValidationError
          ? err.message
          : 'Invalid birth details provided.';
      res.status(400).json({ error: message });
      return;
    }

    const transitDate =
      typeof body.transitDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.transitDate.trim())
        ? body.transitDate.trim()
        : undefined;
    const generatedAt =
      typeof body.generatedAt === 'string' && !Number.isNaN(Date.parse(body.generatedAt.trim()))
        ? new Date(body.generatedAt.trim()).toISOString()
        : undefined;

    try {
      const report = calculateKundliMatching(groom, bride, language, {
        transitDate,
        generatedAt,
      });
      if (process.env.NODE_ENV !== 'production') {
        console.info('[KundliMatchingAPI] /pdf rendering charts', {
          language,
          chartStyle,
          transitDate,
          groomD1: Boolean(report.groomCharts.D1),
          groomD9: Boolean(report.groomCharts.D9),
          brideD1: Boolean(report.brideCharts.D1),
          brideD9: Boolean(report.brideCharts.D9),
        });
      }
      const pdfBuffer = await generateKundliMatchingPdfBuffer(report, {
        chartStyle,
        generatedAt: generatedAt ? new Date(generatedAt) : undefined,
      });

      const groomSeg = sanitizeFileSegment(groom.fullName, 'Groom');
      const brideSeg = sanitizeFileSegment(bride.fullName, 'Bride');
      const filename = `AstroMilaan_Kundli_Matching_${groomSeg}_${brideSeg}.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', String(pdfBuffer.length));
      res.setHeader('Cache-Control', 'no-store');
      res.send(pdfBuffer);
    } catch (err) {
      console.error('[KundliMatching] Unexpected PDF generation error:', err instanceof Error ? err.message : 'Unknown');
      res.status(500).json({
        error: 'An unexpected server error occurred while generating the Kundli Matching PDF report.',
      });
    }
  }
);
